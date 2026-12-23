FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    g++ \
    python3 \
    openjdk-21-jdk-headless \
    nodejs \
    npm \
    golang-go \
    rustc \
    time \
    ca-certificates \
    && npm install -g typescript @types/node \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/* /root/.npm

RUN groupadd -g 10001 runner \
    && useradd -m -u 10001 -g 10001 -s /usr/sbin/nologin runner \
    && mkdir -p /workspace /opt/gocache \
    && GOCACHE=/opt/gocache go build fmt os io bufio strings strconv sort math \
    && chmod -R a+rX /opt/gocache \
    && STDCXX_HDR="$(find /usr/include -name 'stdc++.h' | head -n 1)" \
    && mkdir -p "${STDCXX_HDR}.gch" \
    && g++ -x c++-header -O2 -std=c++17 -Wall -Wextra "${STDCXX_HDR}" -o "${STDCXX_HDR}.gch/O2_cpp17.gch" \
    && g++ -x c++-header -O2 -std=c++20 -Wall -Wextra "${STDCXX_HDR}" -o "${STDCXX_HDR}.gch/O2_cpp20.gch" \
    && g++ -x c++-header -O2 -std=c++23 -Wall -Wextra "${STDCXX_HDR}" -o "${STDCXX_HDR}.gch/O2_cpp23.gch" \
    && chmod -R a+rX "${STDCXX_HDR}.gch" \
    && chown 10001:10001 /workspace

COPY ctrlhell-exec.py /usr/local/bin/ctrlhell-exec
RUN chmod 0755 /usr/local/bin/ctrlhell-exec

USER 10001:10001
WORKDIR /workspace

ENTRYPOINT ["python3", "/usr/local/bin/ctrlhell-exec"]
