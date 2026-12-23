import type { ProblemSeedSpec } from "./types";

export const BATCH_1_PROBLEMS: ProblemSeedSpec[] = [
  // =========================================================================
  // MATHEMATICS (5)
  // =========================================================================
  {
    slug: "signal-harmonic-gcd",
    title: "Signal Harmonic Alignment",
    difficulty: "EASY",
    topics: ["Mathematics"],
    statement:
      "Two telemetry beacons pulse every `A` and `B` milliseconds respectively. Both beacons fire simultaneously at `t = 0`. Find both the earliest positive timestamp when they pulse together again (their LCM) and their synchronization divisor (their GCD).",
    inputFormat: "A single line containing two space-separated integers `A` and `B`.",
    outputFormat: "Print two space-separated integers: `GCD(A, B)` followed by `LCM(A, B)`.",
    constraints: "1 <= A, B <= 10^9",
    examples: [
      { input: "12 18", output: "6 36", explanation: "GCD(12, 18) = 6 and LCM(12, 18) = (12 / 6) * 18 = 36." },
      { input: "7 13", output: "1 91", explanation: "7 and 13 are coprime, so GCD is 1 and LCM is 91." },
    ],
    hints: [
      "Use the Euclidean algorithm to compute GCD in O(log(min(A, B))) time.",
      "Avoid integer overflow when computing LCM by dividing before multiplying: (A / gcd) * B.",
      "Use 64-bit integers since LCM can reach up to 10^18.",
    ],
    editorial:
      "The Euclidean algorithm repeatedly replaces `(a, b)` with `(b, a % b)` until `b == 0`. Once `g = gcd(A, B)` is found, compute `lcm = (A / g) * B` using 64-bit integers so intermediate products never overflow 64-bit bounds.",
    timeComplexity: "O(log(min(A, B)))",
    spaceComplexity: "O(1)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <numeric>
using namespace std;

int main() {
  long long a, b;
  if (!(cin >> a >> b)) return 0;
  long long g = std::gcd(a, b);
  long long l = (a / g) * b;
  cout << g << " " << l << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "12 18", expectedOutput: "6 36" },
      { input: "7 13", expectedOutput: "1 91" },
    ],
    hiddenCases: [
      { input: "1 1", expectedOutput: "1 1" },
      { input: "1000000000 999999999", expectedOutput: "1 999999999000000000" },
      { input: "48 48", expectedOutput: "48 48" },
      { input: "252 105", expectedOutput: "21 1260" },
    ],
  },
  {
    slug: "obsidian-modular-power",
    title: "Obsidian Key Exponentiation",
    difficulty: "EASY",
    topics: ["Mathematics"],
    statement:
      "A cryptographic handshake requires computing `B^E mod M` efficiently for massive exponents. Given integers `B`, `E`, and `M`, return `B^E mod M`.",
    inputFormat: "Three space-separated integers `B`, `E`, and `M`.",
    outputFormat: "A single integer representing `(B^E) mod M`.",
    constraints: "0 <= B <= 10^9, 0 <= E <= 10^18, 1 <= M <= 10^9 + 7",
    examples: [
      { input: "2 10 1000", output: "24", explanation: "2^10 = 1024, and 1024 mod 1000 = 24." },
      { input: "5 0 13", output: "1", explanation: "Any number raised to power 0 modulo M > 1 is 1." },
    ],
    hints: [
      "Multiplying B by itself E times is too slow when E can be 10^18.",
      "Use binary exponentiation: square the base and halve the exponent each step.",
      "Remember the edge case when M = 1 (result is always 0).",
    ],
    editorial:
      "Binary exponentiation decomposes `E` into binary bits. Initialize `res = 1 % M` and `base = B % M`. While `E > 0`, if `E` is odd multiply `res = (res * base) % M`, then square `base = (base * base) % M` and shift `E >>= 1`.",
    timeComplexity: "O(log E)",
    spaceComplexity: "O(1)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
using namespace std;

int main() {
  long long b, e, m;
  if (!(cin >> b >> e >> m)) return 0;
  long long res = 1 % m;
  long long base = b % m;
  while (e > 0) {
    if (e & 1LL) res = (__int128)res * base % m;
    base = (__int128)base * base % m;
    e >>= 1;
  }
  cout << res << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "2 10 1000", expectedOutput: "24" },
      { input: "5 0 13", expectedOutput: "1" },
    ],
    hiddenCases: [
      { input: "10 5 1", expectedOutput: "0" },
      { input: "3 1000000000000 1000000007", expectedOutput: "570188345" },
      { input: "0 0 7", expectedOutput: "1" },
      { input: "123456789 987654321 1000000007", expectedOutput: "652541198" },
    ],
  },
  {
    slug: "prime-sector-sieve",
    title: "Prime Sector Count",
    difficulty: "MEDIUM",
    topics: ["Mathematics"],
    statement:
      "Memory sectors are numbered `1` through `N`. Sectors whose indices are prime numbers are reserved for kernel telemetry. Given two integers `L` and `R`, count how many prime numbers exist in the inclusive range `[L, R]`.",
    inputFormat: "Two space-separated integers `L` and `R`.",
    outputFormat: "A single integer denoting the count of primes in `[L, R]`.",
    constraints: "1 <= L <= R <= 10^6",
    examples: [
      { input: "1 10", output: "4", explanation: "The primes in [1, 10] are 2, 3, 5, and 7." },
      { input: "14 16", output: "0", explanation: "14, 15, and 16 are all composite." },
    ],
    hints: [
      "Checking each number individually up to R in O(R sqrt(R)) can be slow near 10^6.",
      "Precompute primes up to R using the Sieve of Eratosthenes.",
      "Mark multiples starting from i * i for each prime i <= sqrt(R).",
    ],
    editorial:
      "Create a boolean array `isPrime[0..R]` initialized to `true`, setting `0` and `1` to `false`. For each `i` from `2` up to `sqrt(R)`, if `isPrime[i]` is true, mark all multiples starting from `i * i` as `false`. Count entries in `[L, R]` that remain `true`.",
    timeComplexity: "O(R log log R)",
    spaceComplexity: "O(R)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <vector>
using namespace std;

int main() {
  int l, r;
  if (!(cin >> l >> r)) return 0;
  vector<bool> prime(r + 1, true);
  if (r >= 0) prime[0] = false;
  if (r >= 1) prime[1] = false;
  for (int i = 2; 1LL * i * i <= r; ++i) {
    if (prime[i]) {
      for (int j = i * i; j <= r; j += i) prime[j] = false;
    }
  }
  int cnt = 0;
  for (int i = l; i <= r; ++i) if (prime[i]) ++cnt;
  cout << cnt << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "1 10", expectedOutput: "4" },
      { input: "14 16", expectedOutput: "0" },
    ],
    hiddenCases: [
      { input: "2 2", expectedOutput: "1" },
      { input: "1 1", expectedOutput: "0" },
      { input: "1 100", expectedOutput: "25" },
      { input: "1000 2000", expectedOutput: "135" },
    ],
  },
  {
    slug: "lattice-combination-mod",
    title: "Lattice Route Combinations",
    difficulty: "MEDIUM",
    topics: ["Mathematics"],
    statement:
      "A packet traverses a grid requiring `N` total hops where exactly `K` hops move vertically and `N - K` move horizontally. Compute the number of distinct paths `C(N, K) mod 1000000007`.",
    inputFormat: "Two space-separated integers `N` and `K`.",
    outputFormat: "Print `C(N, K) mod 1000000007`.",
    constraints: "0 <= K <= N <= 200000",
    examples: [
      { input: "5 2", output: "10", explanation: "5 choose 2 = (5 * 4) / 2 = 10." },
      { input: "6 0", output: "1", explanation: "Choosing 0 items gives 1 valid combination." },
    ],
    hints: [
      "Precompute factorials modulo P = 10^9 + 7 up to N.",
      "Since P is prime, modular inverse of x is x^(P - 2) mod P by Fermat's Little Theorem.",
      "Compute inverse factorials backwards from N down to 0 in O(N) after one modular exponentiation.",
    ],
    editorial:
      "Precompute `fact[i] = i! mod P` up to `N`. Then compute `invFact[N] = fact[N]^(P - 2) mod P` using binary exponentiation and iterate backwards `invFact[i - 1] = invFact[i] * i mod P`. The answer is `fact[N] * invFact[K] % P * invFact[N - K] % P`.",
    timeComplexity: "O(N + log P)",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <vector>
using namespace std;

static const long long MOD = 1000000007LL;

long long modpow(long long a, long long e) {
  long long r = 1;
  while (e > 0) {
    if (e & 1LL) r = r * a % MOD;
    a = a * a % MOD;
    e >>= 1;
  }
  return r;
}

int main() {
  int n, k;
  if (!(cin >> n >> k)) return 0;
  vector<long long> fact(n + 1, 1), inv(n + 1, 1);
  for (int i = 1; i <= n; ++i) fact[i] = fact[i - 1] * i % MOD;
  inv[n] = modpow(fact[n], MOD - 2);
  for (int i = n; i >= 1; --i) inv[i - 1] = inv[i] * i % MOD;
  long long ans = fact[n] * inv[k] % MOD * inv[n - k] % MOD;
  cout << ans << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "5 2", expectedOutput: "10" },
      { input: "6 0", expectedOutput: "1" },
    ],
    hiddenCases: [
      { input: "10 10", expectedOutput: "1" },
      { input: "20 10", expectedOutput: "184756" },
      { input: "1000 500", expectedOutput: "159835829" },
      { input: "0 0", expectedOutput: "1" },
    ],
  },
  {
    slug: "euler-coprime-firewall",
    title: "Coprime Port Totient",
    difficulty: "HARD",
    topics: ["Mathematics"],
    statement:
      "A firewall assigns port IDs `1` through `N`. Only ports `p` satisfying `GCD(p, N) = 1` are open for encrypted key exchange. Compute Euler's totient `phi(N)` — the count of integers in `[1, N]` coprime to `N`.",
    inputFormat: "A single integer `N`.",
    outputFormat: "Print `phi(N)`.",
    constraints: "1 <= N <= 10^12",
    examples: [
      { input: "9", output: "6", explanation: "1, 2, 4, 5, 7, and 8 are coprime to 9." },
      { input: "13", output: "12", explanation: "13 is prime, so all 1..12 are coprime to it." },
    ],
    hints: [
      "Factorize N by trial division up to sqrt(N).",
      "For each distinct prime factor p dividing N, apply result = result - result / p.",
      "If N > 1 remains after trial division, that remainder is a prime factor as well.",
    ],
    editorial:
      "Using Euler's product formula `phi(N) = N * prod_{p|N} (1 - 1/p)`, iterate `p` from `2` while `p * p <= N`. Whenever `p` divides `N`, divide out all powers of `p` from `N` and update `res -= res / p`. If `N > 1` at the end, update `res -= res / N`.",
    timeComplexity: "O(sqrt(N))",
    spaceComplexity: "O(1)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
using namespace std;

int main() {
  long long n;
  if (!(cin >> n)) return 0;
  long long res = n;
  for (long long p = 2; p * p <= n; ++p) {
    if (n % p == 0) {
      while (n % p == 0) n /= p;
      res -= res / p;
    }
  }
  if (n > 1) res -= res / n;
  cout << res << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "9", expectedOutput: "6" },
      { input: "13", expectedOutput: "12" },
    ],
    hiddenCases: [
      { input: "1", expectedOutput: "1" },
      { input: "36", expectedOutput: "12" },
      { input: "1000000007", expectedOutput: "1000000006" },
      { input: "999999999989", expectedOutput: "999999999988" },
    ],
  },

  // =========================================================================
  // ARRAYS (5)
  // =========================================================================
  {
    slug: "max-net-surge",
    title: "Maximum Load Surge",
    difficulty: "EASY",
    topics: ["Arrays", "Dynamic Programming"],
    statement:
      "You are given an integer array representing per-minute net CPU delta logs (positive for load spikes, negative for cooling drops). Find the maximum sum of any contiguous non-empty subarray.",
    inputFormat:
      "First line contains `N`. Second line contains `N` space-separated integers `A[i]`.",
    outputFormat: "Print the maximum contiguous subarray sum.",
    constraints: "1 <= N <= 200000, -10^9 <= A[i] <= 10^9",
    examples: [
      { input: "6\n-2 4 -1 3 -5 2", output: "6", explanation: "Subarray [4, -1, 3] yields sum 6." },
      { input: "3\n-5 -2 -9", output: "-2", explanation: "Best non-empty subarray is [-2]." },
    ],
    hints: [
      "Track the best subarray ending at the current index.",
      "At index i, either extend the previous subarray or start fresh at A[i].",
      "Initialize global best to A[0] so all-negative arrays work properly.",
    ],
    editorial:
      "Kadane's algorithm scans left to right maintaining `cur = max(A[i], cur + A[i])` and `best = max(best, cur)` using 64-bit integers.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(1)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  long long cur = 0, best = 0;
  for (int i = 0; i < n; ++i) {
    long long x;
    cin >> x;
    if (i == 0) { cur = best = x; }
    else {
      cur = max(x, cur + x);
      best = max(best, cur);
    }
  }
  cout << best << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "6\n-2 4 -1 3 -5 2", expectedOutput: "6" },
      { input: "3\n-5 -2 -9", expectedOutput: "-2" },
    ],
    hiddenCases: [
      { input: "1\n42", expectedOutput: "42" },
      { input: "5\n1 2 3 4 5", expectedOutput: "15" },
      { input: "5\n5 -6 2 4 -1", expectedOutput: "6" },
      { input: "4\n-1000000000 -1000000000 1000000000 1000000000", expectedOutput: "2000000000" },
    ],
  },
  {
    slug: "cyclic-ring-shift",
    title: "Cyclic Ring Buffer Shift",
    difficulty: "EASY",
    topics: ["Arrays"],
    statement:
      "A circular ring buffer holds `N` telemetry integers. Rotate the array to the right by `K` positions in-place and print the resulting sequence.",
    inputFormat:
      "First line contains `N` and `K`. Second line contains `N` space-separated integers.",
    outputFormat: "Print the rotated `N` integers separated by spaces.",
    constraints: "1 <= N <= 200000, 0 <= K <= 10^9",
    examples: [
      { input: "5 2\n1 2 3 4 5", output: "4 5 1 2 3", explanation: "Shifting right by 2 moves [4, 5] to the front." },
      { input: "4 4\n7 8 9 1", output: "7 8 9 1", explanation: "Shifting by N restores the original array." },
    ],
    hints: [
      "Reduce K modulo N first because rotating by N is a no-op.",
      "You can reverse the whole array, then reverse the first K elements, then reverse the rest.",
      "Handle K % N == 0 gracefully.",
    ],
    editorial:
      "Let `k = K % N`. Using three reversals: reverse `[0..N-1]`, reverse `[0..k-1]`, and reverse `[k..N-1]`. This operates in O(N) time and O(1) extra space.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(1) auxiliary",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  long long k;
  if (!(cin >> n >> k)) return 0;
  vector<long long> a(n);
  for (int i = 0; i < n; ++i) cin >> a[i];
  int shift = static_cast<int>(k % n);
  if (shift > 0) {
    reverse(a.begin(), a.end());
    reverse(a.begin(), a.begin() + shift);
    reverse(a.begin() + shift, a.end());
  }
  for (int i = 0; i < n; ++i) {
    if (i) cout << ' ';
    cout << a[i];
  }
  cout << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "5 2\n1 2 3 4 5", expectedOutput: "4 5 1 2 3" },
      { input: "4 4\n7 8 9 1", expectedOutput: "7 8 9 1" },
    ],
    hiddenCases: [
      { input: "1 1000000000\n99", expectedOutput: "99" },
      { input: "3 0\n10 20 30", expectedOutput: "10 20 30" },
      { input: "5 7\n1 2 3 4 5", expectedOutput: "4 5 1 2 3" },
      { input: "2 1\n-5 5", expectedOutput: "5 -5" },
    ],
  },
  {
    slug: "array-selfless-product",
    title: "Prefix Suffix Product Array",
    difficulty: "MEDIUM",
    topics: ["Arrays"],
    statement:
      "Given `N` integers `A[0..N-1]`, compute an array `P` where `P[i]` equals the product of all elements except `A[i]`, taken modulo `1000000007`, WITHOUT using modular division.",
    inputFormat: "First line contains `N`. Second line contains `N` integers `A[i]`.",
    outputFormat: "Print `N` space-separated integers `P[i] mod 1000000007`.",
    constraints: "2 <= N <= 100000, 0 <= A[i] <= 10^9",
    examples: [
      { input: "4\n1 2 3 4", output: "24 12 8 6", explanation: "Product excluding index i gives [24, 12, 8, 6]." },
      { input: "3\n2 0 5", output: "0 10 0", explanation: "Only index 1 excludes 0, yielding 2 * 5 = 10." },
    ],
    hints: [
      "Division fails when zeros appear in the input array.",
      "Compute prefix products in a forward pass into the answer array.",
      "Multiply suffix products backwards with a running scalar variable.",
    ],
    editorial:
      "First store `out[i] = prod_{j < i} A[j] mod M` in a left-to-right pass. Then maintain `suffix = 1` in a right-to-left pass, updating `out[i] = out[i] * suffix % M` and `suffix = suffix * A[i] % M`.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(1) auxiliary",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <vector>
using namespace std;

static const long long MOD = 1000000007LL;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  vector<long long> a(n), out(n, 1);
  for (int i = 0; i < n; ++i) cin >> a[i];
  long long pref = 1;
  for (int i = 0; i < n; ++i) {
    out[i] = pref;
    pref = pref * (a[i] % MOD) % MOD;
  }
  long long suf = 1;
  for (int i = n - 1; i >= 0; --i) {
    out[i] = out[i] * suf % MOD;
    suf = suf * (a[i] % MOD) % MOD;
  }
  for (int i = 0; i < n; ++i) {
    if (i) cout << ' ';
    cout << out[i];
  }
  cout << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "4\n1 2 3 4", expectedOutput: "24 12 8 6" },
      { input: "3\n2 0 5", expectedOutput: "0 10 0" },
    ],
    hiddenCases: [
      { input: "3\n0 0 7", expectedOutput: "0 0 0" },
      { input: "2\n10 20", expectedOutput: "20 10" },
      { input: "4\n1000000000 1000000000 2 3", expectedOutput: "999999965 999999965 147 98" },
      { input: "5\n1 1 1 1 1", expectedOutput: "1 1 1 1 1" },
    ],
  },
  {
    slug: "diagonal-matrix-sweep",
    title: "Anti-Diagonal Matrix Sweep",
    difficulty: "MEDIUM",
    topics: ["Arrays"],
    statement:
      "Given an `R x C` integer matrix, output its elements grouped along anti-diagonals (`row + col = k`) from `k = 0` to `R + C - 2`, ordered from top-most row to bottom-most row on each diagonal.",
    inputFormat: "First line has `R` and `C`. Next `R` lines each contain `C` integers.",
    outputFormat: "Print all `R * C` integers on a single line separated by spaces.",
    constraints: "1 <= R, C <= 500, -10^6 <= grid[r][c] <= 10^6",
    examples: [
      {
        input: "3 3\n1 2 3\n4 5 6\n7 8 9",
        output: "1 2 4 3 5 7 6 8 9",
        explanation: "Anti-diagonals are [1], [2,4], [3,5,7], [6,8], [9].",
      },
    ],
    hints: [
      "Cells on the same anti-diagonal share the invariant r + c = s.",
      "For a given sum s, the starting row is max(0, s - C + 1) and ending row is min(R - 1, s).",
      "Compute col = s - row directly without allocating buckets.",
    ],
    editorial:
      "Iterate diagonal sum `s` from `0` to `R + C - 2`. For each `s`, `r` ranges from `max(0, s - C + 1)` to `min(R - 1, s)`, and `c = s - r`. This emits every cell in O(R * C) time with O(1) extra memory.",
    timeComplexity: "O(R * C)",
    spaceComplexity: "O(1) auxiliary",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int r, c;
  if (!(cin >> r >> c)) return 0;
  vector<vector<int>> g(r, vector<int>(c));
  for (int i = 0; i < r; ++i)
    for (int j = 0; j < c; ++j) cin >> g[i][j];

  bool first = true;
  for (int s = 0; s <= r + c - 2; ++s) {
    int rStart = max(0, s - c + 1);
    int rEnd = min(r - 1, s);
    for (int i = rStart; i <= rEnd; ++i) {
      if (!first) cout << ' ';
      first = false;
      cout << g[i][s - i];
    }
  }
  cout << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "3 3\n1 2 3\n4 5 6\n7 8 9", expectedOutput: "1 2 4 3 5 7 6 8 9" },
      { input: "2 3\n10 20 30\n40 50 60", expectedOutput: "10 20 40 30 50 60" },
    ],
    hiddenCases: [
      { input: "1 1\n5", expectedOutput: "5" },
      { input: "1 4\n1 2 3 4", expectedOutput: "1 2 3 4" },
      { input: "4 1\n1\n2\n3\n4", expectedOutput: "1 2 3 4" },
      { input: "3 2\n1 2\n3 4\n5 6", expectedOutput: "1 2 3 4 5 6" },
    ],
  },
  {
    slug: "smallest-missing-slot",
    title: "Smallest Missing Positive Slot",
    difficulty: "HARD",
    topics: ["Arrays"],
    statement:
      "Worker node IDs are stored in an unsorted array of length `N` (which may contain negative values, zeros, or duplicates). Find the smallest strictly positive integer ID (`>= 1`) missing from the array in linear time.",
    inputFormat: "First line contains `N`. Second line contains `N` integers.",
    outputFormat: "Print the smallest missing positive integer.",
    constraints: "1 <= N <= 200000, -10^9 <= A[i] <= 10^9",
    examples: [
      { input: "4\n3 4 -1 1", output: "2", explanation: "1 is present, 2 is missing." },
      { input: "3\n1 2 3", output: "4", explanation: "1..3 are all present so the answer is 4." },
    ],
    hints: [
      "The answer must lie in the range [1, N + 1].",
      "Use cyclic placement: place each value v in [1, N] at index v - 1 by swapping.",
      "After cyclic swaps, the first index i with A[i] != i + 1 gives answer i + 1.",
    ],
    editorial:
      "Each positive integer `v` in `[1, N]` belongs at index `v - 1`. While `1 <= A[i] <= N` and `A[A[i] - 1] != A[i]`, swap `A[i]` with `A[A[i] - 1]`. Each swap places at least one element into its final position, bounding total swaps to `N`. Finally scan for the first `A[i] != i + 1`.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(1) auxiliary",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  vector<long long> a(n);
  for (int i = 0; i < n; ++i) cin >> a[i];
  for (int i = 0; i < n; ++i) {
    while (a[i] >= 1 && a[i] <= n && a[a[i] - 1] != a[i]) {
      swap(a[i], a[a[i] - 1]);
    }
  }
  for (int i = 0; i < n; ++i) {
    if (a[i] != i + 1) {
      cout << i + 1 << "\\n";
      return 0;
    }
  }
  cout << n + 1 << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "4\n3 4 -1 1", expectedOutput: "2" },
      { input: "3\n1 2 3", expectedOutput: "4" },
    ],
    hiddenCases: [
      { input: "1\n1", expectedOutput: "2" },
      { input: "1\n0", expectedOutput: "1" },
      { input: "5\n2 2 2 2 2", expectedOutput: "1" },
      { input: "5\n5 4 3 2 1", expectedOutput: "6" },
    ],
  },

  // =========================================================================
  // STRINGS (5)
  // =========================================================================
  {
    slug: "run-length-packet-compression",
    title: "Run-Length Log Compression",
    difficulty: "EASY",
    topics: ["Strings"],
    statement:
      "Compress a lowercase telemetry string `S` by replacing each maximal contiguous run of identical characters `c` of length `k` with `c` followed by `k` (even when `k = 1`).",
    inputFormat: "A single non-empty lowercase string `S`.",
    outputFormat: "Print the compressed string.",
    constraints: "1 <= |S| <= 100000",
    examples: [
      { input: "aaabbc", output: "a3b2c1", explanation: "Runs are aaa (3), bb (2), c (1)." },
      { input: "z", output: "z1", explanation: "Single character run yields z1." },
    ],
    hints: [
      "Iterate through S with a running count of consecutive matches.",
      "Flush the character and count whenever the character changes or at the end.",
      "Append to a string buffer in O(N).",
    ],
    editorial:
      "Walk the string with an index `i`, advancing an inner index `j` while `S[j] == S[i]`, appending `S[i]` and `j - i`, then setting `i = j`.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <string>
using namespace std;

int main() {
  string s;
  if (!(cin >> s)) return 0;
  string out;
  out.reserve(s.size() * 2);
  size_t i = 0;
  while (i < s.size()) {
    size_t j = i;
    while (j < s.size() && s[j] == s[i]) ++j;
    out.push_back(s[i]);
    out += to_string(j - i);
    i = j;
  }
  cout << out << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "aaabbc", expectedOutput: "a3b2c1" },
      { input: "z", expectedOutput: "z1" },
    ],
    hiddenCases: [
      { input: "abcd", expectedOutput: "a1b1c1d1" },
      { input: "aaaaaaaaaa", expectedOutput: "a10" },
      { input: "aabbaa", expectedOutput: "a2b2a2" },
      { input: "xxyyyzzzz", expectedOutput: "x2y3z4" },
    ],
  },
  {
    slug: "alphanumeric-mirror-check",
    title: "Sanitized Mirror String",
    difficulty: "EASY",
    topics: ["Strings", "Two Pointers"],
    statement:
      "Given a raw log line `S` containing ASCII printable characters, ignore all non-alphanumeric characters and ignore letter case. Output `YES` if the sanitized characters form a palindrome, or `NO` otherwise.",
    inputFormat: "A single line containing string `S`.",
    outputFormat: "Print `YES` or `NO`.",
    constraints: "1 <= |S| <= 200000",
    examples: [
      { input: "Ctrl: 0x0, lrtC!", output: "YES", explanation: "Sanitized string is ctrl0x0lrtc which reads identically backwards." },
      { input: "stack_overflow", output: "NO", explanation: "Sanitized string stackoverflow is not a palindrome." },
    ],
    hints: [
      "Use two pointers starting from left and right ends.",
      "Advance each pointer past non-alphanumeric characters.",
      "Compare lowercase equivalents of alphanumeric characters.",
    ],
    editorial:
      "Maintain pointers `l = 0` and `r = S.size() - 1`. Skip non-`isalnum` characters from both ends and compare `tolower(S[l]) == tolower(S[r])` in O(N) time and O(1) extra space.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(1)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <cctype>
#include <iostream>
#include <string>
using namespace std;

int main() {
  string s;
  if (!getline(cin, s)) return 0;
  int l = 0, r = static_cast<int>(s.size()) - 1;
  while (l < r) {
    while (l < r && !isalnum(static_cast<unsigned char>(s[l]))) ++l;
    while (l < r && !isalnum(static_cast<unsigned char>(s[r]))) --r;
    if (tolower(static_cast<unsigned char>(s[l])) != tolower(static_cast<unsigned char>(s[r]))) {
      cout << "NO\\n";
      return 0;
    }
    ++l;
    --r;
  }
  cout << "YES\\n";
  return 0;
}`,
    publicCases: [
      { input: "Ctrl: 0x0, lrtC!", expectedOutput: "YES" },
      { input: "stack_overflow", expectedOutput: "NO" },
    ],
    hiddenCases: [
      { input: "!!!", expectedOutput: "YES" },
      { input: "A1b2B1a", expectedOutput: "YES" },
      { input: "0P", expectedOutput: "NO" },
      { input: "No lemon, no melon", expectedOutput: "YES" },
    ],
  },
  {
    slug: "manacher-palindromic-core",
    title: "Longest Palindromic Core",
    difficulty: "MEDIUM",
    topics: ["Strings", "Dynamic Programming"],
    statement:
      "Given a lowercase string `S`, find the length of the longest contiguous palindromic substring in `S`.",
    inputFormat: "A single lowercase string `S`.",
    outputFormat: "A single integer representing the maximum palindrome substring length.",
    constraints: "1 <= |S| <= 5000",
    examples: [
      { input: "abaccaba", output: "8", explanation: "The entire string is a palindrome." },
      { input: "forgeeksskeegfor", output: "10", explanation: "geeksskeeg has length 10." },
    ],
    hints: [
      "Every palindrome expands outward from either a single center (odd length) or a pair center (even length).",
      "Expand around each of the 2N - 1 possible centers.",
      "For larger N up to 10^5, Manacher's algorithm achieves linear O(N) time.",
    ],
    editorial:
      "Manacher's algorithm (or expand-around-center for N <= 5000) computes palindrome radii in O(N) time by transforming `S` with `#` separators and tracking the rightmost boundary `[l, r]`.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
  string s;
  if (!(cin >> s)) return 0;
  string t = "^";
  for (char c : s) { t.push_back('#'); t.push_back(c); }
  t += "#$";
  int n = static_cast<int>(t.size());
  vector<int> p(n, 0);
  int c = 0, r = 0, best = 0;
  for (int i = 1; i < n - 1; ++i) {
    int mir = 2 * c - i;
    if (i < r) p[i] = min(r - i, p[mir]);
    while (t[i + 1 + p[i]] == t[i - 1 - p[i]]) ++p[i];
    if (i + p[i] > r) { c = i; r = i + p[i]; }
    best = max(best, p[i]);
  }
  cout << best << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "abaccaba", expectedOutput: "8" },
      { input: "forgeeksskeegfor", expectedOutput: "10" },
    ],
    hiddenCases: [
      { input: "a", expectedOutput: "1" },
      { input: "abcdef", expectedOutput: "1" },
      { input: "cbbd", expectedOutput: "2" },
      { input: "bananas", expectedOutput: "5" },
    ],
  },
  {
    slug: "kmp-signature-scanner",
    title: "Exact Signature Scanner",
    difficulty: "MEDIUM",
    topics: ["Strings"],
    statement:
      "Given a text stream `T` and a virus signature pattern `P`, find all 0-indexed starting positions where `P` occurs as a contiguous substring of `T` (overlaps allowed).",
    inputFormat: "First line contains `T`. Second line contains `P`.",
    outputFormat:
      "Print all matching 0-indexed start positions in ascending order separated by spaces, or `-1` if no match exists.",
    constraints: "1 <= |P| <= |T| <= 200000",
    examples: [
      { input: "ababa\naba", output: "0 2", explanation: "Pattern aba starts at indices 0 and 2." },
      { input: "hello\nworld", output: "-1", explanation: "Pattern does not occur." },
    ],
    hints: [
      "Naive substring matching is O(|T| * |P|), which times out on repeated characters like 'aaaa...'.",
      "Build the KMP LPS (longest proper prefix which is also suffix) table for P.",
      "Use LPS fallback transitions when a mismatch occurs without moving backwards in T.",
    ],
    editorial:
      "Compute `lps[0..|P|-1]` in `O(|P|)` time. Scan `T` with pointer `i` and pattern pointer `j`: on mismatch, set `j = lps[j - 1]`; on full match `j == |P|`, emit `i - |P|` and set `j = lps[j - 1]` to detect overlapping occurrences.",
    timeComplexity: "O(|T| + |P|)",
    spaceComplexity: "O(|P|)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  string t, p;
  if (!(cin >> t >> p)) return 0;
  int m = static_cast<int>(p.size()), n = static_cast<int>(t.size());
  vector<int> lps(m, 0);
  for (int i = 1, len = 0; i < m;) {
    if (p[i] == p[len]) lps[i++] = ++len;
    else if (len) len = lps[len - 1];
    else lps[i++] = 0;
  }
  vector<int> hits;
  for (int i = 0, j = 0; i < n;) {
    if (t[i] == p[j]) { ++i; ++j; }
    if (j == m) { hits.push_back(i - j); j = lps[j - 1]; }
    else if (i < n && t[i] != p[j]) {
      if (j) j = lps[j - 1];
      else ++i;
    }
  }
  if (hits.empty()) cout << -1 << "\\n";
  else {
    for (size_t k = 0; k < hits.size(); ++k) {
      if (k) cout << ' ';
      cout << hits[k];
    }
    cout << "\\n";
  }
  return 0;
}`,
    publicCases: [
      { input: "ababa\naba", expectedOutput: "0 2" },
      { input: "hello\nworld", expectedOutput: "-1" },
    ],
    hiddenCases: [
      { input: "aaaaa\naa", expectedOutput: "0 1 2 3" },
      { input: "abc\nabc", expectedOutput: "0" },
      { input: "mississippi\nissi", expectedOutput: "1 4" },
      { input: "xyz\na", expectedOutput: "-1" },
    ],
  },
  {
    slug: "cyclic-string-rotations-min",
    title: "Lexicographically Minimal Rotation",
    difficulty: "HARD",
    topics: ["Strings"],
    statement:
      "Given a lowercase string `S`, you may cyclically shift `S` left any number of times. Find and output the lexicographically smallest string obtainable among all cyclic rotations of `S`.",
    inputFormat: "A single lowercase string `S`.",
    outputFormat: "Print the lexicographically smallest cyclic rotation of `S`.",
    constraints: "1 <= |S| <= 100000",
    examples: [
      { input: "cab", output: "abc", explanation: "Rotations are cab, abc, bca; smallest is abc." },
      { input: "bba", output: "abb", explanation: "Rotations are bba, bab, abb; smallest is abb." },
    ],
    hints: [
      "Sorting all N rotations takes O(N^2 log N) time, which is too slow for N = 10^5.",
      "Duval's / Booth's minimal rotation algorithm finds the optimal starting index in O(N).",
      "Compare two candidate start indices i and j with offset k on doubled string S + S.",
    ],
    editorial:
      "Using the two-pointer minimal rotation algorithm on `S + S`: initialize `i = 0, j = 1, k = 0`. While `i < N && j < N && k < N`, compare `S[(i+k)%N]` and `S[(j+k)%N]`. If equal, increment `k`; if `S[i+k] > S[j+k]`, skip `i += k + 1`; else skip `j += k + 1`. Adjust if `i == j` and reset `k = 0`. Start at `min(i, j)`.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <string>
using namespace std;

int main() {
  string s;
  if (!(cin >> s)) return 0;
  int n = static_cast<int>(s.size());
  int i = 0, j = 1, k = 0;
  while (i < n && j < n && k < n) {
    char a = s[(i + k) % n], b = s[(j + k) % n];
    if (a == b) { ++k; }
    else {
      if (a > b) i += k + 1;
      else j += k + 1;
      if (i == j) ++j;
      k = 0;
    }
  }
  int start = min(i, j);
  cout << s.substr(start) + s.substr(0, start) << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "cab", expectedOutput: "abc" },
      { input: "bba", expectedOutput: "abb" },
    ],
    hiddenCases: [
      { input: "a", expectedOutput: "a" },
      { input: "zzzz", expectedOutput: "zzzz" },
      { input: "dbca", expectedOutput: "adbc" },
      { input: "banana", expectedOutput: "abanan" },
    ],
  },

  // =========================================================================
  // HASHING (5)
  // =========================================================================
  {
    slug: "target-latency-pair",
    title: "Target Latency Pair",
    difficulty: "EASY",
    topics: ["Hashing", "Arrays"],
    statement:
      "Given `N` distinct node response times `A[0..N-1]` and a budget `T`, find two distinct indices `i < j` such that `A[i] + A[j] == T`. If multiple pairs exist, output the pair with the smallest `j` (and smallest `i` on tie), or `-1` if none exists.",
    inputFormat:
      "First line contains `N` and `T`. Second line contains `N` space-separated integers.",
    outputFormat: "Print `i j` (0-indexed) or `-1`.",
    constraints: "2 <= N <= 200000, -10^9 <= A[i], T <= 10^9",
    examples: [
      { input: "4 9\n2 7 11 15", output: "0 1", explanation: "A[0] + A[1] = 2 + 7 = 9." },
      { input: "3 10\n1 2 3", output: "-1", explanation: "No pair sums to 10." },
    ],
    hints: [
      "As you scan index j from 0 to N - 1, check whether T - A[j] has already been seen.",
      "Store each seen value's earliest index in a hash map.",
      "Scanning left-to-right naturally finds the smallest j first.",
    ],
    editorial:
      "Insert `(A[j], j)` into an `unordered_map` as `j` increases from `0`. Before inserting `A[j]`, check if `T - A[j]` exists in the map; the first hit immediately minimizes `j`.",
    timeComplexity: "O(N) average",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <unordered_map>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  long long target;
  if (!(cin >> n >> target)) return 0;
  unordered_map<long long, int> seen;
  seen.reserve(n * 2);
  for (int j = 0; j < n; ++j) {
    long long x;
    cin >> x;
    auto it = seen.find(target - x);
    if (it != seen.end()) {
      cout << it->second << " " << j << "\\n";
      return 0;
    }
    if (seen.find(x) == seen.end()) seen[x] = j;
  }
  cout << -1 << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "4 9\n2 7 11 15", expectedOutput: "0 1" },
      { input: "3 10\n1 2 3", expectedOutput: "-1" },
    ],
    hiddenCases: [
      { input: "4 6\n3 2 4 3", expectedOutput: "1 2" },
      { input: "2 -10\n-4 -6", expectedOutput: "0 1" },
      { input: "5 0\n-5 1 2 3 5", expectedOutput: "0 4" },
      { input: "3 5\n5 0 2", expectedOutput: "0 1" },
    ],
  },
  {
    slug: "anagram-signature-groups",
    title: "Anagram Bucket Grouping",
    difficulty: "MEDIUM",
    topics: ["Hashing", "Strings"],
    statement:
      "Given `N` lowercase words, group together words that are anagrams of each other. Sort words inside each group lexicographically, and sort the groups by their first word lexicographically.",
    inputFormat: "First line has `N`. Next `N` lines each contain one lowercase word.",
    outputFormat: "Print each group on its own line with space-separated words.",
    constraints: "1 <= N <= 20000, 1 <= |word| <= 30",
    examples: [
      {
        input: "6\neat\ntea\ntan\nate\nnat\nbat",
        output: "ate eat tea\nbat\nnat tan",
        explanation: "Each line contains one anagram equivalence class sorted alphabetically.",
      },
    ],
    hints: [
      "Two strings are anagrams iff their sorted characters match.",
      "Use the sorted string (or 26-letter frequency key) as the hash map key.",
      "Sort each group, then sort the groups by group[0].",
    ],
    editorial:
      "Map `sorted(word) -> vector<string>`. After inserting all words, sort each vector and then sort all groups lexicographically by their first element.",
    timeComplexity: "O(N * L log L + N log N)",
    spaceComplexity: "O(N * L)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  unordered_map<string, vector<string>> buckets;
  for (int i = 0; i < n; ++i) {
    string w;
    cin >> w;
    string key = w;
    sort(key.begin(), key.end());
    buckets[key].push_back(w);
  }
  vector<vector<string>> groups;
  groups.reserve(buckets.size());
  for (auto& kv : buckets) {
    sort(kv.second.begin(), kv.second.end());
    groups.push_back(move(kv.second));
  }
  sort(groups.begin(), groups.end(), [](const auto& a, const auto& b) {
    return a[0] < b[0];
  });
  for (const auto& g : groups) {
    for (size_t i = 0; i < g.size(); ++i) {
      if (i) cout << ' ';
      cout << g[i];
    }
    cout << "\\n";
  }
  return 0;
}`,
    publicCases: [
      { input: "6\neat\ntea\ntan\nate\nnat\nbat", expectedOutput: "ate eat tea\nbat\nnat tan" },
      { input: "1\nhello", expectedOutput: "hello" },
    ],
    hiddenCases: [
      { input: "3\na\na\na", expectedOutput: "a a a" },
      { input: "4\nabc\ncba\nbca\nxyz", expectedOutput: "abc bca cba\nxyz" },
      { input: "2\ncat\ndog", expectedOutput: "cat\ndog" },
      { input: "4\nd\nc\nb\na", expectedOutput: "a\nb\nc\nd" },
    ],
  },
  {
    slug: "zero-balance-subarrays",
    title: "Exact Sum Subarray Count",
    difficulty: "MEDIUM",
    topics: ["Hashing", "Arrays"],
    statement:
      "Given an integer array `A` of length `N` (with positive, zero, and negative entries) and target integer `K`, count the total number of contiguous subarrays whose sum equals exactly `K`.",
    inputFormat:
      "First line contains `N` and `K`. Second line contains `N` space-separated integers.",
    outputFormat: "Print the total count of subarrays summing to `K`.",
    constraints: "1 <= N <= 200000, -10^9 <= A[i], K <= 10^9",
    examples: [
      { input: "5 3\n1 2 3 -3 3", output: "5", explanation: "[1,2], [1,2,3,-3], [3], [3,-3,3], and [3] at index 4 all sum to 3." },
      { input: "3 0\n0 0 0", output: "6", explanation: "All 6 non-empty subarrays sum to 0." },
    ],
    hints: [
      "Let P[i] be the prefix sum up to index i. Subarray (l..r) has sum K iff P[r] - P[l - 1] == K.",
      "Maintain a hash map counting frequencies of previously seen prefix sums.",
      "Initialize map[0] = 1 to account for subarrays starting at index 0.",
    ],
    editorial:
      "Scan the array maintaining running prefix sum `sum`. At each step, add `freq[sum - K]` to the answer and then increment `freq[sum]`.",
    timeComplexity: "O(N) average",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <unordered_map>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  long long k;
  if (!(cin >> n >> k)) return 0;
  unordered_map<long long, long long> freq;
  freq.reserve(n * 2);
  freq[0] = 1;
  long long sum = 0, ans = 0;
  for (int i = 0; i < n; ++i) {
    long long x;
    cin >> x;
    sum += x;
    auto it = freq.find(sum - k);
    if (it != freq.end()) ans += it->second;
    ++freq[sum];
  }
  cout << ans << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "5 3\n1 2 3 -3 3", expectedOutput: "5" },
      { input: "3 0\n0 0 0", expectedOutput: "6" },
    ],
    hiddenCases: [
      { input: "1 5\n5", expectedOutput: "1" },
      { input: "1 5\n4", expectedOutput: "0" },
      { input: "4 0\n1 -1 1 -1", expectedOutput: "4" },
      { input: "5 10\n2 3 5 5 -5", expectedOutput: "3" },
    ],
  },
  {
    slug: "longest-consecutive-run",
    title: "Longest Consecutive Epoch Run",
    difficulty: "MEDIUM",
    topics: ["Hashing", "Arrays"],
    statement:
      "An unsorted list of `N` build numbers is recorded. Find the length of the longest sequence of consecutive integers present in the list (not necessarily contiguous in array order).",
    inputFormat: "First line contains `N`. Second line contains `N` integers.",
    outputFormat: "Print the maximum consecutive sequence length.",
    constraints: "0 <= N <= 200000, -10^9 <= A[i] <= 10^9",
    examples: [
      { input: "6\n100 4 200 1 3 2", output: "4", explanation: "The consecutive integers 1, 2, 3, 4 form a sequence of length 4." },
      { input: "4\n10 5 10 6", output: "2", explanation: "5 and 6 give length 2." },
    ],
    hints: [
      "Insert all values into a hash set for O(1) membership lookups.",
      "Only start expanding a chain from x when x - 1 is NOT in the set.",
      "Each number is visited at most twice overall, guaranteeing O(N) average time.",
    ],
    editorial:
      "Put all numbers into an `unordered_set`. Iterate over each unique `x` in the set; if `x - 1` is absent, `x` is the start of a consecutive streak. Count `x, x+1, ...` while present and track the maximum streak length.",
    timeComplexity: "O(N) average",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <unordered_set>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  unordered_set<long long> s;
  s.reserve(n * 2 + 1);
  for (int i = 0; i < n; ++i) {
    long long x;
    cin >> x;
    s.insert(x);
  }
  long long best = 0;
  for (long long x : s) {
    if (s.find(x - 1) == s.end()) {
      long long cur = x;
      while (s.find(cur + 1) != s.end()) ++cur;
      best = max(best, cur - x + 1);
    }
  }
  cout << best << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "6\n100 4 200 1 3 2", expectedOutput: "4" },
      { input: "4\n10 5 10 6", expectedOutput: "2" },
    ],
    hiddenCases: [
      { input: "1\n7", expectedOutput: "1" },
      { input: "5\n9 1 4 7 3", expectedOutput: "2" },
      { input: "6\n0 -1 1 2 -2 5", expectedOutput: "5" },
      { input: "5\n10 20 30 40 50", expectedOutput: "1" },
    ],
  },
  {
    slug: "four-channel-zero-sum",
    title: "Four-Channel Equilibrium Tuples",
    difficulty: "HARD",
    topics: ["Hashing", "Arrays"],
    statement:
      "Four independent sensor arrays `A`, `B`, `C`, and `D` each contain `N` integers. Count the number of quadruples `(i, j, k, l)` such that `A[i] + B[j] + C[k] + D[l] == 0`.",
    inputFormat:
      "First line contains `N`. Next 4 lines each contain `N` space-separated integers for `A`, `B`, `C`, and `D`.",
    outputFormat: "Print the total number of zero-sum tuples.",
    constraints: "1 <= N <= 500, -10^8 <= values <= 10^8",
    examples: [
      {
        input: "2\n1 2\n-2 -1\n-1 2\n0 2",
        output: "2",
        explanation: "Tuples (0,0,0,1): 1-2-1+2=0 and (1,1,0,0): 2-1-1+0=0.",
      },
    ],
    hints: [
      "Checking all N^4 tuples is too slow for N = 500.",
      "Split into halves: compute all pairwise sums A[i] + B[j] in a hash map.",
      "For each pair (k, l), add frequency of -(C[k] + D[l]) from the map.",
    ],
    editorial:
      "Meet-in-the-middle reduces `O(N^4)` to `O(N^2)`. Store frequency counts of every `A[i] + B[j]` in an `unordered_map` of size at most `N^2`. Then iterate over all `(k, l)` and accumulate `map[-(C[k] + D[l])]`.",
    timeComplexity: "O(N^2) average",
    spaceComplexity: "O(N^2)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <unordered_map>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  vector<long long> a(n), b(n), c(n), d(n);
  for (int i = 0; i < n; ++i) cin >> a[i];
  for (int i = 0; i < n; ++i) cin >> b[i];
  for (int i = 0; i < n; ++i) cin >> c[i];
  for (int i = 0; i < n; ++i) cin >> d[i];

  unordered_map<long long, long long> ab;
  ab.reserve(n * n * 2);
  for (int i = 0; i < n; ++i)
    for (int j = 0; j < n; ++j)
      ++ab[a[i] + b[j]];

  long long ans = 0;
  for (int k = 0; k < n; ++k) {
    for (int l = 0; l < n; ++l) {
      auto it = ab.find(-(c[k] + d[l]));
      if (it != ab.end()) ans += it->second;
    }
  }
  cout << ans << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "2\n1 2\n-2 -1\n-1 2\n0 2", expectedOutput: "2" },
      { input: "1\n0\n0\n0\n0", expectedOutput: "1" },
    ],
    hiddenCases: [
      { input: "1\n1\n2\n3\n4", expectedOutput: "0" },
      { input: "2\n0 0\n0 0\n0 0\n0 0", expectedOutput: "16" },
      { input: "3\n1 -1 0\n1 -1 0\n1 -1 0\n1 -1 0", expectedOutput: "19" },
      { input: "2\n100000000 0\n-100000000 0\n0 1\n0 -1", expectedOutput: "4" },
    ],
  },
];
