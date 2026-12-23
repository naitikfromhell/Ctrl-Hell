#!/usr/bin/env python3
"""
Hardened in-container compiler & runner for Ctrl+Hell.
Supports single-run mode (Compiler IDE) and batch mode (Online Judge).
Reads JSON payload from stdin, writes files to /workspace tmpfs, compiles once,
and runs each input cleanly in-memory with /usr/bin/time for peak RSS.
"""
import json
import os
import resource
import shutil
import signal
import subprocess
import sys
import time

MAX_OUTPUT_BYTES = 65536
RESULT_PREFIX = "__CTRLHELL_RESULT__:"


def truncate_bytes(data: bytes, limit: int = MAX_OUTPUT_BYTES) -> tuple[str, bool]:
    if len(data) > limit:
        text = data[:limit].decode("utf-8", errors="replace")
        return text + "\n... [output truncated at 64KB limit]", True
    return data.decode("utf-8", errors="replace"), False


def run_limited(
    cmd: list[str],
    cwd: str,
    timeout_s: float,
    stdin_bytes: bytes | None = None,
    env: dict[str, str] | None = None,
    as_limit_bytes: int | None = None,
):
    start = time.monotonic()

    def preexec():
        if as_limit_bytes is not None:
            resource.setrlimit(resource.RLIMIT_AS, (as_limit_bytes, as_limit_bytes))

    proc = subprocess.Popen(
        cmd,
        cwd=cwd,
        stdin=subprocess.PIPE if stdin_bytes is not None else subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        env=env,
        start_new_session=True,
        preexec_fn=preexec if as_limit_bytes is not None else None,
    )
    timed_out = False
    try:
        stdout_bytes, stderr_bytes = proc.communicate(
            input=stdin_bytes, timeout=timeout_s
        )
    except subprocess.TimeoutExpired:
        timed_out = True
        try:
            os.killpg(proc.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        stdout_bytes, stderr_bytes = proc.communicate()

    elapsed_ms = max(1, int((time.monotonic() - start) * 1000))
    return proc.returncode, stdout_bytes, stderr_bytes, elapsed_ms, timed_out


def emit(payload: dict):
    sys.stdout.write(RESULT_PREFIX + json.dumps(payload) + "\n")
    sys.stdout.flush()


def build_commands(lang: str, entry: str, files: list[str], memory_limit_mb: int = 256):
    heap_cap_mb = max(64, min(memory_limit_mb, 384))
    if lang == "C":
        c_files = [f for f in files if f.endswith(".c")] or [entry]
        return (
            ["gcc", "-O2", "-std=c17", "-Wall", "-Wextra", *c_files, "-o", "/workspace/.out_bin", "-lm"],
            ["/workspace/.out_bin"],
        )
    if lang in ("CPP17", "CPP20", "CPP23"):
        std_flag = "-std=c++17" if lang == "CPP17" else "-std=c++20" if lang == "CPP20" else "-std=c++23"
        cpp_files = [f for f in files if f.endswith((".cpp", ".cc", ".cxx"))] or [entry]
        return (
            ["g++", "-O2", std_flag, "-Wall", "-Wextra", *cpp_files, "-o", "/workspace/.out_bin"],
            ["/workspace/.out_bin"],
        )
    if lang == "PYTHON":
        return None, ["python3", "-B", entry]
    if lang == "JAVA":
        java_files = [f for f in files if f.endswith(".java")] or [entry]
        main_class = entry[:-5] if entry.endswith(".java") else entry
        return (
            ["javac", "-d", "/tmp/java_classes", *java_files],
            ["java", f"-Xmx{heap_cap_mb}m", "-cp", "/tmp/java_classes", main_class],
        )
    if lang == "JAVASCRIPT":
        return None, ["node", f"--max-old-space-size={heap_cap_mb}", entry]
    if lang == "TYPESCRIPT":
        ts_files = [f for f in files if f.endswith(".ts")] or [entry]
        js_entry = "/tmp/ts_out/" + (entry[:-3] + ".js" if entry.endswith(".ts") else entry + ".js")
        return (
            [
                "tsc",
                "--target", "ES2022",
                "--module", "commonjs",
                "--strict",
                "--esModuleInterop",
                "--typeRoots", "/usr/local/lib/node_modules/@types",
                "--types", "node",
                "--outDir", "/tmp/ts_out",
                *ts_files,
            ],
            ["node", f"--max-old-space-size={heap_cap_mb}", js_entry],
        )
    if lang == "GO":
        go_files = [f for f in files if f.endswith(".go")] or [entry]
        return (
            ["go", "build", "-o", "/workspace/.out_bin", *go_files],
            ["/workspace/.out_bin"],
        )
    if lang == "RUST":
        return (
            ["rustc", "-O", entry, "-o", "/workspace/.out_bin"],
            ["/workspace/.out_bin"],
        )
    return None, None


def prepare_compile_dirs(lang: str):
    if lang == "JAVA":
        os.makedirs("/tmp/java_classes", exist_ok=True)
    elif lang == "TYPESCRIPT":
        os.makedirs("/tmp/ts_out", exist_ok=True)
    elif lang == "GO":
        if os.path.exists("/opt/gocache"):
            shutil.copytree("/opt/gocache", "/tmp/gocache", dirs_exist_ok=True)
        else:
            os.makedirs("/tmp/gocache", exist_ok=True)
        os.makedirs("/tmp/gopath", exist_ok=True)


def execute_single_case(
    lang: str,
    run_cmd: list[str],
    workspace: str,
    timeout_ms: int,
    memory_limit_mb: int,
    stdin_text: str,
    env: dict[str, str],
):
    timeout_s = timeout_ms / 1000.0
    metrics_file = "/tmp/.ctrlhell_mem_kb"
    if os.path.exists(metrics_file):
        try:
            os.remove(metrics_file)
        except OSError:
            pass

    as_limit_bytes = (
        (memory_limit_mb + 16) * 1024 * 1024
        if lang in ("C", "CPP17", "CPP20", "CPP23", "PYTHON", "RUST")
        else None
    )

    timed_cmd = ["/usr/bin/time", "-o", metrics_file, "-f", "%M", *run_cmd]
    rc, out_bytes, err_bytes, exec_ms, timed_out = run_limited(
        timed_cmd,
        workspace,
        timeout_s,
        stdin_bytes=stdin_text.encode("utf-8"),
        env=env,
        as_limit_bytes=as_limit_bytes,
    )

    peak_memory_kb = None
    if os.path.exists(metrics_file):
        try:
            with open(metrics_file, "r", encoding="utf-8") as mf:
                lines = mf.read().strip().splitlines()
                if lines:
                    peak_memory_kb = int(lines[-1].strip())
        except Exception:
            peak_memory_kb = None

    stdout_str, out_trunc = truncate_bytes(out_bytes)
    stderr_str, err_trunc = truncate_bytes(err_bytes)

    if timed_out:
        return {
            "verdict": "TIME_LIMIT_EXCEEDED",
            "stdout": stdout_str,
            "stderr": stderr_str or f"Process terminated after exceeding {timeout_ms}ms limit.",
            "executionTimeMs": timeout_ms,
            "peakMemoryKb": peak_memory_kb,
        }

    if out_trunc or err_trunc:
        return {
            "verdict": "OUTPUT_LIMIT_EXCEEDED",
            "stdout": stdout_str,
            "stderr": stderr_str,
            "executionTimeMs": exec_ms,
            "peakMemoryKb": peak_memory_kb,
        }

    if rc == 137 or rc == -9 or (peak_memory_kb is not None and peak_memory_kb > memory_limit_mb * 1024):
        return {
            "verdict": "MEMORY_LIMIT_EXCEEDED",
            "stdout": stdout_str,
            "stderr": stderr_str or f"Process exceeded {memory_limit_mb}MB memory limit.",
            "executionTimeMs": exec_ms,
            "peakMemoryKb": peak_memory_kb,
        }

    if rc != 0:
        return {
            "verdict": "RUNTIME_ERROR",
            "stdout": stdout_str,
            "stderr": stderr_str or f"Process exited with non-zero status {rc}.",
            "exitCode": rc,
            "executionTimeMs": exec_ms,
            "peakMemoryKb": peak_memory_kb,
        }

    return {
        "verdict": "ACCEPTED",
        "stdout": stdout_str,
        "stderr": stderr_str,
        "exitCode": 0,
        "executionTimeMs": exec_ms,
        "peakMemoryKb": peak_memory_kb,
    }


def main():
    raw_job = sys.stdin.read()
    job = json.loads(raw_job)

    mode = job.get("mode", "single")
    lang = job["language"]
    entry = os.path.basename(job["entryFile"])
    file_entries = job["files"]
    timeout_ms = min(max(int(job.get("timeoutMs", 2500)), 500), 10000)
    memory_limit_mb = min(max(int(job.get("memoryLimitMb", 256)), 64), 512)
    compile_timeout_s = 15.0
    workspace = "/workspace"

    files = []
    for item in file_entries:
        name = os.path.basename(item["name"])
        with open(os.path.join(workspace, name), "w", encoding="utf-8") as sf:
            sf.write(item["content"])
        files.append(name)

    env = {
        "PATH": "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
        "HOME": "/tmp",
        "TMPDIR": "/tmp",
        "GOCACHE": "/tmp/gocache",
        "GOPATH": "/tmp/gopath",
        "GOMEMLIMIT": f"{memory_limit_mb}MiB",
        "LANG": "C.UTF-8",
    }

    compile_cmd, run_cmd = build_commands(lang, entry, files, memory_limit_mb)
    if run_cmd is None:
        emit({"verdict": "INTERNAL_JUDGE_ERROR", "stderr": f"Unsupported language: {lang}"})
        return

    if compile_cmd is not None:
        prepare_compile_dirs(lang)
        rc, c_out, c_err, c_ms, c_to = run_limited(
            compile_cmd, workspace, compile_timeout_s, env=env
        )
        if c_to:
            emit({
                "verdict": "COMPILATION_ERROR",
                "compileOutput": "Compilation timed out after 15s.",
                "executionTimeMs": c_ms,
                "results": [],
            })
            return
        if rc != 0:
            err_text, _ = truncate_bytes(c_err or c_out)
            emit({
                "verdict": "COMPILATION_ERROR",
                "compileOutput": err_text,
                "executionTimeMs": c_ms,
                "results": [],
            })
            return

    if mode == "batch":
        cases = job.get("testCases", [])
        stop_on_runtime_fault = bool(job.get("stopOnError", True))
        results = []
        for tc in cases:
            outcome = execute_single_case(
                lang, run_cmd, workspace, timeout_ms, memory_limit_mb, tc.get("input", ""), env
            )
            outcome["id"] = tc.get("id")
            results.append(outcome)
            if stop_on_runtime_fault and outcome["verdict"] != "ACCEPTED":
                break
        emit({"verdict": "ACCEPTED", "results": results})
        return

    # Legacy single-run mode (Phase 2 Compiler IDE)
    stdin_text = job.get("stdin", "")
    emit(execute_single_case(lang, run_cmd, workspace, timeout_ms, memory_limit_mb, stdin_text, env))


if __name__ == "__main__":
    main()
