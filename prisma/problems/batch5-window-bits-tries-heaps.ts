import type { ProblemSeedSpec } from "./types";

export const BATCH_5_PROBLEMS: ProblemSeedSpec[] = [
  // =========================================================================
  // SLIDING WINDOW (5)
  // =========================================================================
  {
    slug: "fixed-window-max-avg",
    title: "Peak Window Throughput Sum",
    difficulty: "EASY",
    topics: ["Sliding Window", "Arrays"],
    statement:
      "Given `N` integers `A[0..N-1]` and window length `K`, find the maximum sum among all contiguous subarrays of exact length `K`.",
    inputFormat: "First line has `N` and `K`. Second line has `N` integers.",
    outputFormat: "Print the maximum K-length subarray sum.",
    constraints: "1 <= K <= N <= 200000, -10^9 <= A[i] <= 10^9",
    examples: [
      { input: "6 3\n1 12 -5 -6 50 3", output: "47", explanation: "Window [-6, 50, 3] yields sum 47." },
    ],
    hints: [
      "Compute sum of the first K elements.",
      "Slide right by adding A[i] and subtracting A[i - K].",
      "Track the running maximum with 64-bit integers.",
    ],
    editorial:
      "Fixed-size sliding window computes the answer in a single `O(N)` pass and `O(1)` extra space.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n, k;
  if (!(cin >> n >> k)) return 0;
  vector<long long> a(n);
  for (int i = 0; i < n; ++i) cin >> a[i];
  long long cur = 0;
  for (int i = 0; i < k; ++i) cur += a[i];
  long long best = cur;
  for (int i = k; i < n; ++i) {
    cur += a[i] - a[i - k];
    best = max(best, cur);
  }
  cout << best << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "6 3\n1 12 -5 -6 50 3", expectedOutput: "47" },
      { input: "1 1\n-5", expectedOutput: "-5" },
    ],
    hiddenCases: [
      { input: "4 4\n1 2 3 4", expectedOutput: "10" },
      { input: "5 2\n-1 -2 -3 -4 -5", expectedOutput: "-3" },
      { input: "5 2\n10 20 5 15 30", expectedOutput: "45" },
      { input: "3 1\n7 9 2", expectedOutput: "9" },
    ],
  },
  {
    slug: "longest-unique-char-span",
    title: "Longest Unique Character Span",
    difficulty: "MEDIUM",
    topics: ["Sliding Window", "Strings", "Hashing"],
    statement:
      "Given an ASCII string `S` (no spaces), find the length of the longest contiguous substring containing no duplicate characters.",
    inputFormat: "A single non-empty string `S`.",
    outputFormat: "Print the maximum unique-character window length.",
    constraints: "1 <= |S| <= 200000",
    examples: [
      { input: "abcabcbb", output: "3", explanation: "Substring 'abc' has length 3." },
      { input: "bbbbb", output: "1", explanation: "Only single character 'b' is unique." },
    ],
    hints: [
      "Track the last seen index of every ASCII character in a 256-entry array.",
      "Move the left pointer to max(left, last[c] + 1) upon seeing a repeat.",
      "Update maxLen = max(maxLen, right - left + 1).",
    ],
    editorial:
      "Sliding window with `last[256]` runs in strict `O(N)` time and `O(1)` space.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(1)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
  string s;
  if (!(cin >> s)) return 0;
  vector<int> last(256, -1);
  int left = 0, best = 0;
  for (int r = 0; r < static_cast<int>(s.size()); ++r) {
    unsigned char ch = static_cast<unsigned char>(s[r]);
    if (last[ch] >= left) left = last[ch] + 1;
    last[ch] = r;
    best = max(best, r - left + 1);
  }
  cout << best << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "abcabcbb", expectedOutput: "3" },
      { input: "bbbbb", expectedOutput: "1" },
    ],
    hiddenCases: [
      { input: "pwwkew", expectedOutput: "3" },
      { input: "a", expectedOutput: "1" },
      { input: "abcdef", expectedOutput: "6" },
      { input: "abba", expectedOutput: "2" },
    ],
  },
  {
    slug: "minimal-target-subarray",
    title: "Shortest Threshold Subarray",
    difficulty: "MEDIUM",
    topics: ["Sliding Window", "Two Pointers"],
    statement:
      "Given `N` positive integers `A[0..N-1]` and a target threshold `T`, find the minimum length of a contiguous subarray whose sum is greater than or equal to `T` (or `0` if none exists).",
    inputFormat: "First line has `N` and `T`. Second line has `N` positive integers.",
    outputFormat: "Print the minimum valid subarray length, or `0`.",
    constraints: "1 <= N <= 200000, 1 <= A[i] <= 10^9, 1 <= T <= 10^15",
    examples: [
      { input: "6 7\n2 3 1 2 4 3", output: "2", explanation: "Subarray [4, 3] has sum 7 and length 2." },
    ],
    hints: [
      "Because all elements are positive, expanding right increases sum and shrinking left decreases sum.",
      "Shrink left while curSum >= T, updating minLen each time.",
    ],
    editorial:
      "Two-pointer variable sliding window runs in `O(N)` time because `left` and `right` each advance at most `N` times.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  long long target;
  if (!(cin >> n >> target)) return 0;
  vector<long long> a(n);
  for (int i = 0; i < n; ++i) cin >> a[i];
  long long sum = 0;
  int l = 0, best = n + 1;
  for (int r = 0; r < n; ++r) {
    sum += a[r];
    while (sum >= target) {
      best = min(best, r - l + 1);
      sum -= a[l++];
    }
  }
  cout << (best > n ? 0 : best) << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "6 7\n2 3 1 2 4 3", expectedOutput: "2" },
      { input: "3 100\n1 2 3", expectedOutput: "0" },
    ],
    hiddenCases: [
      { input: "1 5\n5", expectedOutput: "1" },
      { input: "4 4\n1 4 4 1", expectedOutput: "1" },
      { input: "5 11\n1 2 3 4 5", expectedOutput: "3" },
      { input: "4 10\n2 3 2 3", expectedOutput: "4" },
    ],
  },
  {
    slug: "flip-k-zeros-window",
    title: "Longest Fault-Tolerant Streak",
    difficulty: "MEDIUM",
    topics: ["Sliding Window"],
    statement:
      "A binary heartbeat array of length `N` contains `1` (healthy) and `0` (dropped). Given fault budget `K` allowing at most `K` dropped packets to be masked as `1`, find the maximum consecutive healthy streak length.",
    inputFormat: "First line has `N` and `K`. Second line has `N` integers in `{0, 1}`.",
    outputFormat: "Print the maximum achievable streak length.",
    constraints: "1 <= N <= 200000, 0 <= K <= N",
    examples: [
      { input: "11 2\n1 1 1 0 0 0 1 1 1 1 0", output: "6", explanation: "Masking two zeros yields [0..0,1,1,1,1,1,1] of length 6." },
    ],
    hints: [
      "Track zeroCount inside [left..right].",
      "While zeroCount > K, move left rightward.",
      "Maximize right - left + 1.",
    ],
    editorial:
      "Sliding window keeps at most `K` zeros inside `[left, right]` in `O(N)` time.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n, k;
  if (!(cin >> n >> k)) return 0;
  vector<int> a(n);
  for (int i = 0; i < n; ++i) cin >> a[i];
  int l = 0, zeros = 0, best = 0;
  for (int r = 0; r < n; ++r) {
    if (a[r] == 0) ++zeros;
    while (zeros > k) if (a[l++] == 0) --zeros;
    best = max(best, r - l + 1);
  }
  cout << best << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "11 2\n1 1 1 0 0 0 1 1 1 1 0", expectedOutput: "6" },
      { input: "5 0\n1 0 1 1 0", expectedOutput: "2" },
    ],
    hiddenCases: [
      { input: "4 4\n0 0 0 0", expectedOutput: "4" },
      { input: "4 0\n0 0 0 0", expectedOutput: "0" },
      { input: "6 1\n1 0 1 1 0 1", expectedOutput: "4" },
      { input: "1 0\n1", expectedOutput: "1" },
    ],
  },
  {
    slug: "minimum-cover-substring",
    title: "Minimum Covering Window",
    difficulty: "HARD",
    topics: ["Sliding Window", "Strings", "Hashing"],
    statement:
      "Given strings `S` and `T` (ASCII characters without spaces), find the shortest contiguous substring of `S` containing every character of `T` with at least its multiplicity in `T`. Output `NONE` if impossible; if ties exist, output the earliest occurrence.",
    inputFormat: "First line contains `S`. Second line contains `T`.",
    outputFormat: "Print the shortest covering substring or `NONE`.",
    constraints: "1 <= |S|, |T| <= 200000",
    examples: [
      { input: "ADOBECODEBANC\nABC", output: "BANC", explanation: "BANC covers A, B, C in 4 chars." },
    ],
    hints: [
      "Count required character frequencies from T and track how many distinct required characters remain unsatisfied.",
      "Expand right until requiredRemaining == 0, then shrink left as tightly as possible while staying valid.",
      "Record minimum (len, startIdx).",
    ],
    editorial:
      "Two-pointer frequency tracking finds the minimal covering window in `O(|S| + |T|)` time using a fixed 256-entry count table.",
    timeComplexity: "O(|S| + |T|)",
    spaceComplexity: "O(1)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <climits>
#include <iostream>
#include <string>
using namespace std;

int main() {
  string s, t;
  if (!(cin >> s >> t)) return 0;
  int need[256] = {0};
  int required = 0;
  for (unsigned char c : t) {
    if (need[c] == 0) ++required;
    ++need[c];
  }
  int l = 0, formed = 0, bestLen = INT_MAX, bestStart = 0;
  int have[256] = {0};
  for (int r = 0; r < static_cast<int>(s.size()); ++r) {
    unsigned char ch = static_cast<unsigned char>(s[r]);
    ++have[ch];
    if (need[ch] > 0 && have[ch] == need[ch]) ++formed;
    while (l <= r && formed == required) {
      if (r - l + 1 < bestLen) {
        bestLen = r - l + 1;
        bestStart = l;
      }
      unsigned char lc = static_cast<unsigned char>(s[l++]);
      --have[lc];
      if (need[lc] > 0 && have[lc] < need[lc]) --formed;
    }
  }
  if (bestLen == INT_MAX) cout << "NONE\\n";
  else cout << s.substr(bestStart, bestLen) << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "ADOBECODEBANC\nABC", expectedOutput: "BANC" },
      { input: "a\naa", expectedOutput: "NONE" },
    ],
    hiddenCases: [
      { input: "a\na", expectedOutput: "a" },
      { input: "aa\naa", expectedOutput: "aa" },
      { input: "cabwefgewcwaefgcf\ncae", expectedOutput: "cwae" },
      { input: "xyz\nab", expectedOutput: "NONE" },
    ],
  },

  // =========================================================================
  // TWO POINTERS (5)
  // =========================================================================
  {
    slug: "dedup-sorted-stream",
    title: "In-Place Sorted Deduplication",
    difficulty: "EASY",
    topics: ["Two Pointers", "Arrays"],
    statement:
      "Given a non-decreasing sorted array `A` of `N` integers, remove duplicates in-place so each unique integer appears once, then print the unique count `K` followed by the `K` unique elements.",
    inputFormat: "First line has `N`. Second line has `N` sorted integers.",
    outputFormat: "First line prints `K`. Second line prints `K` unique integers.",
    constraints: "1 <= N <= 200000, -10^9 <= A[i] <= 10^9",
    examples: [
      { input: "6\n1 1 2 2 2 5", output: "3\n1 2 5", explanation: "3 unique values: 1, 2, 5." },
    ],
    hints: [
      "Keep write index w = 1 and scan r from 1 to N - 1.",
      "Whenever A[r] != A[w - 1], write A[w++] = A[r].",
    ],
    editorial:
      "Fast/slow two-pointer compaction runs in `O(N)` time and `O(1)` auxiliary space.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(1) auxiliary",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  vector<long long> a(n);
  for (int i = 0; i < n; ++i) cin >> a[i];
  int w = 1;
  for (int r = 1; r < n; ++r) {
    if (a[r] != a[w - 1]) a[w++] = a[r];
  }
  cout << w << "\\n";
  for (int i = 0; i < w; ++i) {
    if (i) cout << ' ';
    cout << a[i];
  }
  cout << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "6\n1 1 2 2 2 5", expectedOutput: "3\n1 2 5" },
      { input: "1\n7", expectedOutput: "1\n7" },
    ],
    hiddenCases: [
      { input: "4\n3 3 3 3", expectedOutput: "1\n3" },
      { input: "4\n-5 -2 0 10", expectedOutput: "4\n-5 -2 0 10" },
      { input: "5\n1 2 2 3 3", expectedOutput: "3\n1 2 3" },
      { input: "2\n0 0", expectedOutput: "1\n0" },
    ],
  },
  {
    slug: "container-max-reservoir",
    title: "Maximum Containment Reservoir",
    difficulty: "MEDIUM",
    topics: ["Two Pointers", "Greedy Algorithms"],
    statement:
      "`N` vertical barrier walls stand at positions `0..N-1` with heights `H[0..N-1]`. Choose two walls `i < j` maximizing trapped water volume `min(H[i], H[j]) * (j - i)`.",
    inputFormat: "First line has `N`. Second line has `N` non-negative heights.",
    outputFormat: "Print the maximum area.",
    constraints: "2 <= N <= 200000, 0 <= H[i] <= 10^9",
    examples: [
      { input: "9\n1 8 6 2 5 4 8 3 7", output: "49", explanation: "Walls at index 1 (height 8) and index 8 (height 7) hold 7 * 7 = 49." },
    ],
    hints: [
      "Place pointers l = 0 and r = N - 1.",
      "Moving the taller wall inward can never improve the area because width shrinks while min height stays capped by the shorter wall.",
      "Always advance the shorter wall inward.",
    ],
    editorial:
      "Opposite-end two pointers discard the limiting shorter wall at each step in `O(N)` time and `O(1)` space.",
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
  vector<long long> h(n);
  for (int i = 0; i < n; ++i) cin >> h[i];
  int l = 0, r = n - 1;
  long long best = 0;
  while (l < r) {
    best = max(best, min(h[l], h[r]) * (r - l));
    if (h[l] < h[r]) ++l;
    else --r;
  }
  cout << best << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "9\n1 8 6 2 5 4 8 3 7", expectedOutput: "49" },
      { input: "2\n1 1", expectedOutput: "1" },
    ],
    hiddenCases: [
      { input: "2\n0 100", expectedOutput: "0" },
      { input: "5\n4 3 2 1 4", expectedOutput: "16" },
      { input: "4\n1 2 4 3", expectedOutput: "4" },
      { input: "3\n1000000000 1 1000000000", expectedOutput: "2000000000" },
    ],
  },
  {
    slug: "three-sum-zero-triplets",
    title: "Unique Zero-Sum Triplets",
    difficulty: "MEDIUM",
    topics: ["Two Pointers", "Sorting"],
    statement:
      "Given `N` integers `A[0..N-1]`, find all unique triplets `(a, b, c)` with `a <= b <= c` and `a + b + c == 0`. Print each unique triplet sorted lexicographically on its own line, or `NONE` if no such triplet exists.",
    inputFormat: "First line has `N`. Second line has `N` integers.",
    outputFormat: "Print sorted unique triplets on separate lines, or `NONE`.",
    constraints: "3 <= N <= 3000, -10^6 <= A[i] <= 10^6",
    examples: [
      { input: "6\n-1 0 1 2 -1 -4", output: "-1 -1 2\n-1 0 1", explanation: "Only two unique zero-sum triplets exist." },
    ],
    hints: [
      "Sort A ascending.",
      "Fix index i (skipping duplicates i > 0 && A[i] == A[i-1]) and run opposite two pointers l = i + 1, r = N - 1.",
      "Skip duplicate values on l and r after recording a match.",
    ],
    editorial:
      "Sorting + outer anchor + two-pointer sweep resolves all unique zero-sum triplets in `O(N^2)` time and `O(1)` extra space.",
    timeComplexity: "O(N^2)",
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
  sort(a.begin(), a.end());
  bool found = false;
  for (int i = 0; i < n - 2; ++i) {
    if (i > 0 && a[i] == a[i - 1]) continue;
    int l = i + 1, r = n - 1;
    while (l < r) {
      long long s = a[i] + a[l] + a[r];
      if (s < 0) ++l;
      else if (s > 0) --r;
      else {
        found = true;
        cout << a[i] << " " << a[l] << " " << a[r] << "\\n";
        long long lv = a[l], rv = a[r];
        while (l < r && a[l] == lv) ++l;
        while (l < r && a[r] == rv) --r;
      }
    }
  }
  if (!found) cout << "NONE\\n";
  return 0;
}`,
    publicCases: [
      { input: "6\n-1 0 1 2 -1 -4", expectedOutput: "-1 -1 2\n-1 0 1" },
      { input: "3\n0 1 1", expectedOutput: "NONE" },
    ],
    hiddenCases: [
      { input: "3\n0 0 0", expectedOutput: "0 0 0" },
      { input: "5\n0 0 0 0 0", expectedOutput: "0 0 0" },
      { input: "5\n-2 0 1 1 2", expectedOutput: "-2 0 2\n-2 1 1" },
      { input: "4\n1 2 -2 -1", expectedOutput: "NONE" },
    ],
  },
  {
    slug: "sorted-squares-merge",
    title: "Sorted Magnitude Squares",
    difficulty: "EASY",
    topics: ["Two Pointers", "Arrays"],
    statement:
      "Given a non-decreasing sorted array `A` of `N` integers (which may include negative values), output an array of the squares `A[i]^2` sorted in non-decreasing order in `O(N)` time.",
    inputFormat: "First line has `N`. Second line has `N` sorted integers.",
    outputFormat: "Print `N` sorted squares separated by spaces.",
    constraints: "1 <= N <= 200000, -10^9 <= A[i] <= 10^9",
    examples: [
      { input: "5\n-4 -1 0 3 10", output: "0 1 9 16 100", explanation: "Merged squares from largest outer magnitudes inward." },
    ],
    hints: [
      "Largest squares always sit at the extreme ends (l = 0 or r = N - 1).",
      "Fill the output array from index N - 1 down to 0 by comparing |A[l]| vs |A[r]|.",
    ],
    editorial:
      "Two pointers converging from both ends fill `res` backwards in `O(N)` time without sorting.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  vector<long long> a(n), res(n);
  for (int i = 0; i < n; ++i) cin >> a[i];
  int l = 0, r = n - 1, pos = n - 1;
  while (l <= r) {
    long long ls = a[l] * a[l], rs = a[r] * a[r];
    if (ls > rs) { res[pos--] = ls; ++l; }
    else { res[pos--] = rs; --r; }
  }
  for (int i = 0; i < n; ++i) {
    if (i) cout << ' ';
    cout << res[i];
  }
  cout << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "5\n-4 -1 0 3 10", expectedOutput: "0 1 9 16 100" },
      { input: "4\n-7 -3 2 3", expectedOutput: "4 9 9 49" },
    ],
    hiddenCases: [
      { input: "1\n-5", expectedOutput: "25" },
      { input: "4\n-4 -3 -2 -1", expectedOutput: "1 4 9 16" },
      { input: "4\n1 2 3 4", expectedOutput: "1 4 9 16" },
      { input: "3\n-100000 0 100000", expectedOutput: "0 10000000000 10000000000" },
    ],
  },
  {
    slug: "trapped-rain-elevation",
    title: "Trapped Elevation Rainwater",
    difficulty: "HARD",
    topics: ["Two Pointers", "Stacks"],
    statement:
      "Given `N` non-negative integers `H[0..N-1]` representing an elevation map where each bar has width `1`, calculate the total volume of water trapped between bars after rain.",
    inputFormat: "First line has `N`. Second line has `N` non-negative heights.",
    outputFormat: "Print total trapped water volume.",
    constraints: "1 <= N <= 200000, 0 <= H[i] <= 10^9",
    examples: [
      { input: "12\n0 1 0 2 1 0 1 3 2 1 2 1", output: "6", explanation: "6 unit squares trapped in pockets." },
    ],
    hints: [
      "Water above bar i equals min(maxLeft[i], maxRight[i]) - H[i].",
      "Use two pointers l = 0, r = N - 1 tracking leftMax and rightMax in O(1) space.",
      "Whichever side has smaller max height determines water trapped at its pointer.",
    ],
    editorial:
      "Two-pointer invariant (`if (leftMax <= rightMax)`) guarantees `leftMax` is the tight lower bound at `l`, computing exact trapped volume in `O(N)` time and `O(1)` space.",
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
  vector<long long> h(n);
  for (int i = 0; i < n; ++i) cin >> h[i];
  int l = 0, r = n - 1;
  long long lMax = 0, rMax = 0, water = 0;
  while (l < r) {
    lMax = max(lMax, h[l]);
    rMax = max(rMax, h[r]);
    if (lMax <= rMax) {
      water += lMax - h[l++];
    } else {
      water += rMax - h[r--];
    }
  }
  cout << water << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "12\n0 1 0 2 1 0 1 3 2 1 2 1", expectedOutput: "6" },
      { input: "6\n4 2 0 3 2 5", expectedOutput: "9" },
    ],
    hiddenCases: [
      { input: "1\n10", expectedOutput: "0" },
      { input: "3\n1 2 3", expectedOutput: "0" },
      { input: "3\n3 0 3", expectedOutput: "3" },
      { input: "5\n5 0 2 0 5", expectedOutput: "13" },
    ],
  },

  // =========================================================================
  // BIT MANIPULATION (5)
  // =========================================================================
  {
    slug: "lone-unpaired-signal",
    title: "Singleton Signal Identifier",
    difficulty: "EASY",
    topics: ["Bit Manipulation"],
    statement:
      "In an array of `2*M + 1` integers, every value appears exactly twice except one unique ID appearing once. Identify that unique ID in `O(1)` extra space.",
    inputFormat: "First line contains `N`. Second line contains `N` integers.",
    outputFormat: "Print the unique integer.",
    constraints: "1 <= N <= 200001 (N odd), -10^9 <= A[i] <= 10^9",
    examples: [
      { input: "5\n4 1 2 1 2", output: "4", explanation: "1^1=0, 2^2=0, leaving 4." },
    ],
    hints: [
      "XOR satisfies x ^ x = 0 and x ^ 0 = x, and is associative/commutative.",
      "XOR every integer in the array together.",
    ],
    editorial:
      "Accumulating `ans ^= x` cancels every paired number leaving the singleton.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(1)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  long long x = 0, v;
  for (int i = 0; i < n; ++i) { cin >> v; x ^= v; }
  cout << x << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "5\n4 1 2 1 2", expectedOutput: "4" },
      { input: "1\n99", expectedOutput: "99" },
    ],
    hiddenCases: [
      { input: "3\n-5 10 -5", expectedOutput: "10" },
      { input: "5\n0 7 7 3 3", expectedOutput: "0" },
      { input: "5\n-1000000000 5 -1000000000 5 -99", expectedOutput: "-99" },
      { input: "3\n2 2 1", expectedOutput: "1" },
    ],
  },
  {
    slug: "range-set-bits-count",
    title: "Prefix Popcount Array",
    difficulty: "EASY",
    topics: ["Bit Manipulation", "Dynamic Programming"],
    statement:
      "Given non-negative integer `N`, output `N + 1` integers where the `i`-th number (`0 <= i <= N`) is the count of `1` bits (popcount) in the binary representation of `i`.",
    inputFormat: "A single integer `N`.",
    outputFormat: "Print `N + 1` space-separated popcounts.",
    constraints: "0 <= N <= 100000",
    examples: [
      { input: "5", output: "0 1 1 2 1 2", explanation: "Binary bits: 0(0), 1(1), 10(1), 11(2), 100(1), 101(2)." },
    ],
    hints: [
      "Use DP: bits[i] = bits[i >> 1] + (i & 1).",
      "Alternatively bits[i] = bits[i & (i - 1)] + 1.",
    ],
    editorial:
      "Right-shifting `i` drops its LSB, so `bits[i] = bits[i >> 1] + (i & 1)` computes every popcount in `O(N)` total time.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  vector<int> bits(n + 1, 0);
  for (int i = 1; i <= n; ++i) bits[i] = bits[i >> 1] + (i & 1);
  for (int i = 0; i <= n; ++i) {
    if (i) cout << ' ';
    cout << bits[i];
  }
  cout << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "5", expectedOutput: "0 1 1 2 1 2" },
      { input: "2", expectedOutput: "0 1 1" },
    ],
    hiddenCases: [
      { input: "0", expectedOutput: "0" },
      { input: "1", expectedOutput: "0 1" },
      { input: "7", expectedOutput: "0 1 1 2 1 2 2 3" },
      { input: "8", expectedOutput: "0 1 1 2 1 2 2 3 1" },
    ],
  },
  {
    slug: "triple-except-one",
    title: "Triplet Lone Element",
    difficulty: "MEDIUM",
    topics: ["Bit Manipulation"],
    statement:
      "Every integer in an array of `N` signed 32-bit integers appears exactly three times except one element appearing once. Find that unique element in `O(1)` extra space.",
    inputFormat: "First line contains `N`. Second line contains `N` 32-bit integers.",
    outputFormat: "Print the unique integer.",
    constraints: "1 <= N <= 200000, -2^31 <= A[i] <= 2^31 - 1",
    examples: [
      { input: "7\n0 1 0 1 0 1 99", output: "99", explanation: "0 and 1 each appear 3 times; 99 appears once." },
    ],
    hints: [
      "Sum the bits at each of the 32 bit positions modulo 3.",
      "Or use two bitmasks `ones` and `twos`: ones = (ones ^ x) & ~twos; twos = (twos ^ x) & ~ones.",
    ],
    editorial:
      "The 2-bit state machine `(ones, twos)` counts each bit modulo 3 across all 32 bit positions in parallel in `O(N)` time and `O(1)` space.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(1)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <cstdint>
#include <iostream>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  int32_t ones = 0, twos = 0;
  for (int i = 0; i < n; ++i) {
    int32_t x;
    cin >> x;
    ones = (ones ^ x) & ~twos;
    twos = (twos ^ x) & ~ones;
  }
  cout << ones << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "7\n0 1 0 1 0 1 99", expectedOutput: "99" },
      { input: "4\n2 2 3 2", expectedOutput: "3" },
    ],
    hiddenCases: [
      { input: "1\n-7", expectedOutput: "-7" },
      { input: "4\n-5 -5 -5 -12", expectedOutput: "-12" },
      { input: "7\n10 20 10 10 20 20 0", expectedOutput: "0" },
      { input: "4\n2147483647 1 1 1", expectedOutput: "2147483647" },
    ],
  },
  {
    slug: "bitwise-and-interval",
    title: "Range Bitwise AND",
    difficulty: "MEDIUM",
    topics: ["Bit Manipulation"],
    statement:
      "Given two non-negative integers `L` and `R` (`L <= R`), compute the bitwise AND of all integers in the inclusive range `[L, R]`.",
    inputFormat: "Two space-separated integers `L` and `R`.",
    outputFormat: "Print `L & (L+1) & ... & R`.",
    constraints: "0 <= L <= R <= 2^60",
    examples: [
      { input: "5 7", output: "4", explanation: "5(101) & 6(110) & 7(111) = 4(100)." },
    ],
    hints: [
      "Bitwise AND of a range preserves only the common binary prefix of L and R.",
      "Right-shift both L and R until L == R, counting shifts, then shift back left.",
      "Alternatively strip lowest set bit of R while R > L: R &= (R - 1).",
    ],
    editorial:
      "While `R > L`, clearing the lowest set bit of `R` (`R &= (R - 1)`) collapses all differing suffix bits in at most `60` iterations.",
    timeComplexity: "O(log R)",
    spaceComplexity: "O(1)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
using namespace std;

int main() {
  unsigned long long l, r;
  if (!(cin >> l >> r)) return 0;
  while (r > l) r &= (r - 1);
  cout << r << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "5 7", expectedOutput: "4" },
      { input: "0 0", expectedOutput: "0" },
    ],
    hiddenCases: [
      { input: "1 2147483647", expectedOutput: "0" },
      { input: "12 15", expectedOutput: "12" },
      { input: "100 100", expectedOutput: "100" },
      { input: "1024 1031", expectedOutput: "1024" },
    ],
  },
  {
    slug: "maximum-xor-pair",
    title: "Maximum Pairwise XOR",
    difficulty: "HARD",
    topics: ["Bit Manipulation", "Tries"],
    statement:
      "Given `N` non-negative integers `A[0..N-1]` (`0 <= A[i] < 2^31`), find the maximum possible value of `A[i] XOR A[j]` across any pair `0 <= i, j < N`.",
    inputFormat: "First line contains `N`. Second line contains `N` integers.",
    outputFormat: "Print the maximum XOR value.",
    constraints: "1 <= N <= 100000, 0 <= A[i] <= 2^31 - 1",
    examples: [
      { input: "6\n3 10 5 25 2 8", output: "28", explanation: "5 ^ 25 = 28." },
    ],
    hints: [
      "Insert every number's 31 bits (MSB to LSB) into a binary Trie.",
      "To maximize XOR for number x, greedily walk the opposite bit (1 - bit) whenever that branch exists.",
    ],
    editorial:
      "A binary Trie over 31 bits lets each number find its maximum-XOR partner in `O(31)` steps, giving `O(N log(max A))` total time.",
    timeComplexity: "O(31 * N)",
    spaceComplexity: "O(31 * N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <array>
#include <iostream>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  vector<unsigned int> a(n);
  for (int i = 0; i < n; ++i) cin >> a[i];
  vector<array<int, 2>> trie(1, {-1, -1});
  trie.reserve(n * 32);
  auto insert = [&](unsigned int x) {
    int cur = 0;
    for (int b = 30; b >= 0; --b) {
      int bit = (x >> b) & 1U;
      if (trie[cur][bit] == -1) {
        trie[cur][bit] = static_cast<int>(trie.size());
        trie.push_back({-1, -1});
      }
      cur = trie[cur][bit];
    }
  };
  auto query = [&](unsigned int x) {
    int cur = 0;
    unsigned int ans = 0;
    for (int b = 30; b >= 0; --b) {
      int bit = (x >> b) & 1U;
      int want = 1 - bit;
      if (trie[cur][want] != -1) {
        ans |= (1U << b);
        cur = trie[cur][want];
      } else {
        cur = trie[cur][bit];
      }
    }
    return ans;
  };
  unsigned int best = 0;
  for (unsigned int x : a) insert(x);
  for (unsigned int x : a) best = max(best, query(x));
  cout << best << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "6\n3 10 5 25 2 8", expectedOutput: "28" },
      { input: "1\n5", expectedOutput: "0" },
    ],
    hiddenCases: [
      { input: "2\n0 0", expectedOutput: "0" },
      { input: "4\n8 10 2 5", expectedOutput: "15" },
      { input: "3\n14 70 53", expectedOutput: "115" },
      { input: "2\n2147483647 0", expectedOutput: "2147483647" },
    ],
  },

  // =========================================================================
  // TRIES (5)
  // =========================================================================
  {
    slug: "prefix-trie-dictionary",
    title: "Prefix Trie Command Engine",
    difficulty: "EASY",
    topics: ["Tries"],
    statement:
      "Process `Q` dictionary queries over lowercase words:\n- `ADD w`: Insert word `w`.\n- `WORD w`: Print `YES` if `w` was inserted as a complete word, else `NO`.\n- `PREF p`: Print `YES` if any inserted word starts with prefix `p`, else `NO`.",
    inputFormat: "First line has `Q`. Next `Q` lines have `ADD w`, `WORD w`, or `PREF p`.",
    outputFormat: "Print `YES` or `NO` for each `WORD` and `PREF` query.",
    constraints: "1 <= Q <= 50000, sum of string lengths <= 200000",
    examples: [
      {
        input: "6\nADD ctrl\nADD hell\nWORD ctrl\nWORD he\nPREF he\nPREF xyz",
        output: "YES\nNO\nYES\nNO",
        explanation: "ctrl is a full word; he is a prefix of hell.",
      },
    ],
    hints: [
      "Represent each Trie node with 26 child indices initialized to -1 and a boolean isEnd flag.",
      "Follow child edges character by character for ADD, WORD, and PREF.",
    ],
    editorial:
      "Flat vector-backed Trie nodes prevent pointer overhead and support `O(|w|)` inserts and queries.",
    timeComplexity: "O(sum |w|)",
    spaceComplexity: "O(sum |w|)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <array>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Node {
  array<int, 26> nxt;
  bool isEnd = false;
  Node() { nxt.fill(-1); }
};

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int q;
  if (!(cin >> q)) return 0;
  vector<Node> trie(1);
  while (q--) {
    string op, s;
    cin >> op >> s;
    if (op == "ADD") {
      int cur = 0;
      for (char c : s) {
        int ch = c - 'a';
        if (trie[cur].nxt[ch] == -1) {
          trie[cur].nxt[ch] = static_cast<int>(trie.size());
          trie.emplace_back();
        }
        cur = trie[cur].nxt[ch];
      }
      trie[cur].isEnd = true;
    } else {
      int cur = 0;
      bool ok = true;
      for (char c : s) {
        int ch = c - 'a';
        if (trie[cur].nxt[ch] == -1) { ok = false; break; }
        cur = trie[cur].nxt[ch];
      }
      if (op == "WORD") cout << (ok && trie[cur].isEnd ? "YES" : "NO") << "\\n";
      else cout << (ok ? "YES" : "NO") << "\\n";
    }
  }
  return 0;
}`,
    publicCases: [
      {
        input: "6\nADD ctrl\nADD hell\nWORD ctrl\nWORD he\nPREF he\nPREF xyz",
        expectedOutput: "YES\nNO\nYES\nNO",
      },
    ],
    hiddenCases: [
      { input: "3\nWORD a\nADD a\nWORD a", expectedOutput: "NO\nYES" },
      { input: "4\nADD apple\nPREF app\nWORD app\nADD app", expectedOutput: "YES\nNO" },
      { input: "5\nADD code\nADD coder\nPREF cod\nWORD code\nWORD coder", expectedOutput: "YES\nYES\nYES" },
      { input: "3\nADD test\nPREF testing\nPREF test", expectedOutput: "NO\nYES" },
    ],
  },
  {
    slug: "trie-autocomplete-top3",
    title: "Lexicographical Prefix Autocomplete",
    difficulty: "MEDIUM",
    topics: ["Tries", "Strings"],
    statement:
      "Given a dictionary of `N` lowercase words (possibly with duplicates; treat as unique set) and a search query string `Q`, for every prefix `Q[0..i]` (`0 <= i < |Q|`), print up to `3` lexicographically smallest words in the dictionary sharing that prefix (or `NONE`).",
    inputFormat: "First line has `N`. Next `N` lines have dictionary words. Final line has `Q`.",
    outputFormat: "Print `|Q|` lines, each containing space-separated matching words or `NONE`.",
    constraints: "1 <= N <= 10000, 1 <= |word|, |Q| <= 100",
    examples: [
      {
        input: "5\nmobile\nmouse\nmoneypot\nmonitor\nmousepad\nmouse",
        output: "mobile moneypot monitor\nmobile moneypot monitor\nmouse mousepad\nmouse mousepad\nmouse mousepad",
        explanation: "Top 3 lexicographical suggestions for m, mo, mou, mous, mouse.",
      },
    ],
    hints: [
      "Insert unique words into a Trie, or sort unique words and maintain top-3 word indices per Trie node.",
      "Sorting words first means the first 3 words passing through any Trie node are automatically the 3 lexicographically smallest!",
    ],
    editorial:
      "Sort and deduplicate the dictionary first, then insert into a Trie storing up to 3 word indices at every visited node. Querying each prefix of `Q` takes `O(1)` per character.",
    timeComplexity: "O(N log N * L + |Q|)",
    spaceComplexity: "O(N * L)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <array>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Node {
  array<int, 26> nxt;
  vector<int> top;
  Node() { nxt.fill(-1); }
};

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  vector<string> words(n);
  for (int i = 0; i < n; ++i) cin >> words[i];
  sort(words.begin(), words.end());
  words.erase(unique(words.begin(), words.end()), words.end());
  string query;
  cin >> query;

  vector<Node> trie(1);
  for (int idx = 0; idx < static_cast<int>(words.size()); ++idx) {
    int cur = 0;
    for (char c : words[idx]) {
      int ch = c - 'a';
      if (trie[cur].nxt[ch] == -1) {
        trie[cur].nxt[ch] = static_cast<int>(trie.size());
        trie.emplace_back();
      }
      cur = trie[cur].nxt[ch];
      if (trie[cur].top.size() < 3) trie[cur].top.push_back(idx);
    }
  }

  int cur = 0;
  bool dead = false;
  for (char c : query) {
    if (!dead) {
      int ch = c - 'a';
      if (trie[cur].nxt[ch] == -1) dead = true;
      else cur = trie[cur].nxt[ch];
    }
    if (dead || trie[cur].top.empty()) {
      cout << "NONE\\n";
    } else {
      for (size_t i = 0; i < trie[cur].top.size(); ++i) {
        if (i) cout << ' ';
        cout << words[trie[cur].top[i]];
      }
      cout << "\\n";
    }
  }
  return 0;
}`,
    publicCases: [
      {
        input: "5\nmobile\nmouse\nmoneypot\nmonitor\nmousepad\nmouse",
        expectedOutput:
          "mobile moneypot monitor\nmobile moneypot monitor\nmouse mousepad\nmouse mousepad\nmouse mousepad",
      },
    ],
    hiddenCases: [
      { input: "2\nalpha\nbeta\ngamma", expectedOutput: "NONE\nNONE\nNONE\nNONE\nNONE" },
      { input: "4\na\nab\nabc\nabcd\nabx", expectedOutput: "a ab abc\nab abc abcd\nNONE" },
      { input: "3\ncode\ncode\ncoder\ncode", expectedOutput: "code coder\ncode coder\ncode coder\ncode coder" },
      { input: "1\nhello\nhi", expectedOutput: "hello\nNONE" },
    ],
  },
  {
    slug: "trie-shortest-root-replace",
    title: "Prefix Root Compression",
    difficulty: "MEDIUM",
    topics: ["Tries", "Strings"],
    statement:
      "Given `D` root tokens and `M` words in a log line, replace each word with its shortest matching prefix root from the dictionary (or keep the word unchanged if no root is a prefix).",
    inputFormat:
      "First line has `D` and `M`. Second line has `D` lowercase root words. Third line has `M` lowercase log words.",
    outputFormat: "Print the `M` compressed words separated by spaces.",
    constraints: "1 <= D <= 1000, 1 <= M <= 20000, word lengths <= 100",
    examples: [
      { input: "3 4\ncat bat rat\nthe cattle was rattled", output: "the cat was rat", explanation: "cattle->cat, rattled->rat." },
    ],
    hints: [
      "Insert all root tokens into a Trie marking end-of-root nodes.",
      "For each log word, walk down the Trie and stop immediately at the FIRST node with isRoot == true.",
    ],
    editorial:
      "Stopping at the first `isRoot` marker encountered while traversing each word guarantees the shortest root prefix in `O(sum |word|)` time.",
    timeComplexity: "O(sum |roots| + sum |words|)",
    spaceComplexity: "O(sum |roots|)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <array>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Node {
  array<int, 26> nxt;
  bool isRoot = false;
  Node() { nxt.fill(-1); }
};

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int d, m;
  if (!(cin >> d >> m)) return 0;
  vector<Node> trie(1);
  for (int i = 0; i < d; ++i) {
    string r;
    cin >> r;
    int cur = 0;
    for (char c : r) {
      int ch = c - 'a';
      if (trie[cur].nxt[ch] == -1) {
        trie[cur].nxt[ch] = static_cast<int>(trie.size());
        trie.emplace_back();
      }
      cur = trie[cur].nxt[ch];
    }
    trie[cur].isRoot = true;
  }
  for (int i = 0; i < m; ++i) {
    string w;
    cin >> w;
    int cur = 0, prefixLen = -1;
    for (int j = 0; j < static_cast<int>(w.size()); ++j) {
      int ch = w[j] - 'a';
      if (trie[cur].nxt[ch] == -1) break;
      cur = trie[cur].nxt[ch];
      if (trie[cur].isRoot) { prefixLen = j + 1; break; }
    }
    if (i) cout << ' ';
    cout << (prefixLen == -1 ? w : w.substr(0, prefixLen));
  }
  cout << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "3 4\ncat bat rat\nthe cattle was rattled", expectedOutput: "the cat was rat" },
      { input: "3 4\na b c\naadsfasf absbs bbab cadsfafs", expectedOutput: "a a b c" },
    ],
    hiddenCases: [
      { input: "2 3\ncatt cat\ncattle catty dog", expectedOutput: "cat cat dog" },
      { input: "1 2\nxyz\nxy x", expectedOutput: "xy x" },
      { input: "2 2\nab abc\nabcd abc", expectedOutput: "ab ab" },
      { input: "1 1\na\na", expectedOutput: "a" },
    ],
  },
  {
    slug: "trie-wildcard-matcher",
    title: "Dot-Wildcard Trie Search",
    difficulty: "MEDIUM",
    topics: ["Tries", "Backtracking"],
    statement:
      "Process `Q` commands:\n- `ADD w`: Insert lowercase word `w`.\n- `FIND p`: Search for pattern `p` where `.` matches any single lowercase letter. Output `MATCH` or `MISS`.",
    inputFormat: "First line has `Q`. Next `Q` lines contain `ADD w` or `FIND p`.",
    outputFormat: "Print `MATCH` or `MISS` for each `FIND` command.",
    constraints: "1 <= Q <= 20000, word/pattern lengths <= 25",
    examples: [
      {
        input: "6\nADD bad\nADD dad\nADD mad\nFIND pad\nFIND .ad\nFIND b..",
        output: "MISS\nMATCH\nMATCH",
        explanation: ".ad matches bad/dad/mad; b.. matches bad.",
      },
    ],
    hints: [
      "Insert words normally into a 26-way Trie.",
      "For FIND, run DFS(node, idx): exact letters follow one edge; '.' branches across all non-null children.",
    ],
    editorial:
      "Trie DFS explores single child transitions for letters and up to 26 existing children for wildcard `'.'`.",
    timeComplexity: "O(|w|) insert, O(26^dots) search",
    spaceComplexity: "O(sum |w|)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <array>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Node {
  array<int, 26> nxt;
  bool isEnd = false;
  Node() { nxt.fill(-1); }
};

vector<Node> trie(1);

bool match(int node, const string& p, size_t idx) {
  if (idx == p.size()) return trie[node].isEnd;
  if (p[idx] == '.') {
    for (int c = 0; c < 26; ++c) {
      if (trie[node].nxt[c] != -1 && match(trie[node].nxt[c], p, idx + 1)) return true;
    }
    return false;
  }
  int ch = p[idx] - 'a';
  if (trie[node].nxt[ch] == -1) return false;
  return match(trie[node].nxt[ch], p, idx + 1);
}

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int q;
  if (!(cin >> q)) return 0;
  while (q--) {
    string op, s;
    cin >> op >> s;
    if (op == "ADD") {
      int cur = 0;
      for (char c : s) {
        int ch = c - 'a';
        if (trie[cur].nxt[ch] == -1) {
          trie[cur].nxt[ch] = static_cast<int>(trie.size());
          trie.emplace_back();
        }
        cur = trie[cur].nxt[ch];
      }
      trie[cur].isEnd = true;
    } else {
      cout << (match(0, s, 0) ? "MATCH" : "MISS") << "\\n";
    }
  }
  return 0;
}`,
    publicCases: [
      {
        input: "6\nADD bad\nADD dad\nADD mad\nFIND pad\nFIND .ad\nFIND b..",
        expectedOutput: "MISS\nMATCH\nMATCH",
      },
    ],
    hiddenCases: [
      { input: "3\nADD a\nFIND .\nFIND ..", expectedOutput: "MATCH\nMISS" },
      { input: "4\nADD hello\nFIND h.llo\nFIND h..l\nFIND .....", expectedOutput: "MATCH\nMISS\nMATCH" },
      { input: "2\nFIND .\nADD x", expectedOutput: "MISS" },
      { input: "4\nADD ab\nADD ac\nFIND a.\nFIND .b", expectedOutput: "MATCH\nMATCH" },
    ],
  },
  {
    slug: "word-break-trie-dp",
    title: "Dictionary Token Segmentation",
    difficulty: "HARD",
    topics: ["Tries", "Dynamic Programming"],
    statement:
      "Given a target string `S` and `D` dictionary words, determine whether `S` can be segmented into a sequence of one or more dictionary words (words may be reused).",
    inputFormat: "First line contains `S`. Second line has `D`. Next `D` lines each contain one lowercase dictionary word.",
    outputFormat: "Print `SEGMENTABLE` or `IMPOSSIBLE`.",
    constraints: "1 <= |S| <= 5000, 1 <= D <= 1000, word length <= 50",
    examples: [
      { input: "ctrlhellcode\n3\nctrl\nhell\ncode", output: "SEGMENTABLE", explanation: "ctrl + hell + code." },
      { input: "catsandog\n5\ncats\ndog\nsand\nand\ncat", output: "IMPOSSIBLE", explanation: "Cannot cover entire string cleanly." },
    ],
    hints: [
      "Insert all dictionary words into a Trie.",
      "Let dp[i] be true if S[0..i-1] is segmentable, with dp[0] = true.",
      "For each i where dp[i] is true, walk the Trie forward from S[i] and set dp[j + 1] = true at every word end.",
    ],
    editorial:
      "Combining Trie traversal with bottom-up `dp[0..|S|]` avoids hashing substrings and completes in `O(|S| * maxWordLen)` time.",
    timeComplexity: "O(|S| * maxWordLen + sum |words|)",
    spaceComplexity: "O(|S| + sum |words|)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <array>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Node {
  array<int, 26> nxt;
  bool isEnd = false;
  Node() { nxt.fill(-1); }
};

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  string s;
  int d;
  if (!(cin >> s >> d)) return 0;
  vector<Node> trie(1);
  for (int i = 0; i < d; ++i) {
    string w;
    cin >> w;
    int cur = 0;
    for (char c : w) {
      int ch = c - 'a';
      if (trie[cur].nxt[ch] == -1) {
        trie[cur].nxt[ch] = static_cast<int>(trie.size());
        trie.emplace_back();
      }
      cur = trie[cur].nxt[ch];
    }
    trie[cur].isEnd = true;
  }
  int n = static_cast<int>(s.size());
  vector<bool> dp(n + 1, false);
  dp[0] = true;
  for (int i = 0; i < n; ++i) {
    if (!dp[i]) continue;
    int cur = 0;
    for (int j = i; j < n; ++j) {
      int ch = s[j] - 'a';
      if (trie[cur].nxt[ch] == -1) break;
      cur = trie[cur].nxt[ch];
      if (trie[cur].isEnd) dp[j + 1] = true;
    }
  }
  cout << (dp[n] ? "SEGMENTABLE" : "IMPOSSIBLE") << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "ctrlhellcode\n3\nctrl\nhell\ncode", expectedOutput: "SEGMENTABLE" },
      { input: "catsandog\n5\ncats\ndog\nsand\nand\ncat", expectedOutput: "IMPOSSIBLE" },
    ],
    hiddenCases: [
      { input: "aaaa\n2\na\naa", expectedOutput: "SEGMENTABLE" },
      { input: "a\n1\nb", expectedOutput: "IMPOSSIBLE" },
      { input: "applepenapple\n2\napple\npen", expectedOutput: "SEGMENTABLE" },
      { input: "abcd\n2\nab\nc", expectedOutput: "IMPOSSIBLE" },
    ],
  },

  // =========================================================================
  // HEAPS (5)
  // =========================================================================
  {
    slug: "kth-largest-in-stream",
    title: "K-th Largest Telemetry Metric",
    difficulty: "EASY",
    topics: ["Heaps"],
    statement:
      "Given `N` integers `A[0..N-1]` and `K`, find the `K`-th largest element (`1`-indexed, counting duplicates; e.g. `K=1` is max) using a size-`K` min-heap.",
    inputFormat: "First line has `N` and `K`. Second line has `N` integers.",
    outputFormat: "Print the `K`-th largest value.",
    constraints: "1 <= K <= N <= 200000, -10^9 <= A[i] <= 10^9",
    examples: [
      { input: "6 2\n3 2 1 5 6 4", output: "5", explanation: "Sorted descending: 6, 5, 4, 3, 2, 1 -> 2nd is 5." },
    ],
    hints: [
      "Maintain a min-heap whose size never exceeds K.",
      "Push each element; if size > K, pop the smallest.",
      "The root of the heap at the end is the K-th largest element.",
    ],
    editorial:
      "A min-heap of size `K` processes the entire stream in `O(N log K)` time and `O(K)` memory.",
    timeComplexity: "O(N log K)",
    spaceComplexity: "O(K)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <functional>
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n, k;
  if (!(cin >> n >> k)) return 0;
  priority_queue<long long, vector<long long>, greater<long long>> pq;
  for (int i = 0; i < n; ++i) {
    long long x;
    cin >> x;
    pq.push(x);
    if (static_cast<int>(pq.size()) > k) pq.pop();
  }
  cout << pq.top() << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "6 2\n3 2 1 5 6 4", expectedOutput: "5" },
      { input: "9 4\n3 2 3 1 2 4 5 5 6", expectedOutput: "4" },
    ],
    hiddenCases: [
      { input: "1 1\n-10", expectedOutput: "-10" },
      { input: "4 4\n10 20 30 40", expectedOutput: "10" },
      { input: "4 1\n10 20 30 40", expectedOutput: "40" },
      { input: "5 3\n5 5 5 5 5", expectedOutput: "5" },
    ],
  },
  {
    slug: "rope-wire-min-splice",
    title: "Minimum Cable Splice Cost",
    difficulty: "EASY",
    topics: ["Heaps", "Greedy Algorithms"],
    statement:
      "You have `N` fiber cable segments of lengths `L[0..N-1]`. Joining two cables of lengths `x` and `y` yields one cable of length `x + y` at cost `x + y`. Find the minimum total cost to join all `N` cables into a single cable.",
    inputFormat: "First line has `N`. Second line has `N` positive integers.",
    outputFormat: "Print the minimum total splice cost.",
    constraints: "1 <= N <= 200000, 1 <= L[i] <= 10^9",
    examples: [
      { input: "4\n4 3 2 6", output: "29", explanation: "2+3=5(5), 4+5=9(9), 9+6=15(15) -> 5+9+15 = 29." },
    ],
    hints: [
      "Always merge the two shortest remaining cables first (Huffman greedy pattern).",
      "Push all lengths into a min-heap and repeat popping two items and pushing their sum until 1 remains.",
    ],
    editorial:
      "Min-heap greedy merging combines the two shortest cables at each step in `O(N log N)` time.",
    timeComplexity: "O(N log N)",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <functional>
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  priority_queue<long long, vector<long long>, greater<long long>> pq;
  for (int i = 0; i < n; ++i) {
    long long x;
    cin >> x;
    pq.push(x);
  }
  long long cost = 0;
  while (pq.size() > 1) {
    long long a = pq.top(); pq.pop();
    long long b = pq.top(); pq.pop();
    cost += a + b;
    pq.push(a + b);
  }
  cout << cost << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "4\n4 3 2 6", expectedOutput: "29" },
      { input: "1\n100", expectedOutput: "0" },
    ],
    hiddenCases: [
      { input: "2\n5 7", expectedOutput: "12" },
      { input: "3\n1 2 3", expectedOutput: "9" },
      { input: "5\n1 1 1 1 1", expectedOutput: "12" },
      { input: "4\n10 20 30 40", expectedOutput: "190" },
    ],
  },
  {
    slug: "top-k-frequent-codes",
    title: "Top-K Frequent Error Codes",
    difficulty: "MEDIUM",
    topics: ["Heaps", "Hashing"],
    statement:
      "Given `N` integer error codes and `K`, output the `K` most frequent error codes ordered by frequency descending (tie-break smaller code ID first).",
    inputFormat: "First line has `N` and `K`. Second line has `N` integers.",
    outputFormat: "Print `K` space-separated error codes.",
    constraints: "1 <= N <= 200000, 1 <= K <= number of unique codes",
    examples: [
      { input: "6 2\n1 1 1 2 2 3", output: "1 2", explanation: "1 occurs 3x, 2 occurs 2x." },
    ],
    hints: [
      "Count frequencies in a hash map.",
      "Push (freq, -code) or custom comparator into a heap/sort.",
      "Return the top K codes.",
    ],
    editorial:
      "Count occurrences with `unordered_map`, then maintain a size-`K` min-heap (or partial sort) ordered by `(freq asc, code desc)` so the final reversed output has highest frequency and smallest code first.",
    timeComplexity: "O(N + U log K)",
    spaceComplexity: "O(U)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <queue>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n, k;
  if (!(cin >> n >> k)) return 0;
  unordered_map<long long, int> freq;
  freq.reserve(n * 2);
  for (int i = 0; i < n; ++i) {
    long long x;
    cin >> x;
    ++freq[x];
  }
  using Item = pair<int, long long>;
  auto cmp = [](const Item& a, const Item& b) {
    if (a.first != b.first) return a.first > b.first;
    return a.second < b.second;
  };
  priority_queue<Item, vector<Item>, decltype(cmp)> pq(cmp);
  for (const auto& kv : freq) {
    pq.emplace(kv.second, kv.first);
    if (static_cast<int>(pq.size()) > k) pq.pop();
  }
  vector<long long> out;
  while (!pq.empty()) {
    out.push_back(pq.top().second);
    pq.pop();
  }
  reverse(out.begin(), out.end());
  for (size_t i = 0; i < out.size(); ++i) {
    if (i) cout << ' ';
    cout << out[i];
  }
  cout << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "6 2\n1 1 1 2 2 3", expectedOutput: "1 2" },
      { input: "4 2\n5 3 5 3", expectedOutput: "3 5" },
    ],
    hiddenCases: [
      { input: "1 1\n42", expectedOutput: "42" },
      { input: "5 3\n9 8 7 8 9", expectedOutput: "8 9 7" },
      { input: "6 2\n-1 -1 -2 -2 -2 5", expectedOutput: "-2 -1" },
      { input: "4 4\n4 3 2 1", expectedOutput: "1 2 3 4" },
    ],
  },
  {
    slug: "merge-k-sorted-logs",
    title: "Merge K Sorted Event Streams",
    difficulty: "MEDIUM",
    topics: ["Heaps", "Linked Lists"],
    statement:
      "You are given `K` non-decreasing sorted arrays of integers. Merge all of them into a single sorted sequence using a min-heap.",
    inputFormat:
      "First line contains `K`. Each of the next `K` lines starts with length `L_i` followed by `L_i` sorted integers.",
    outputFormat: "Print all merged integers on one line separated by spaces (or `EMPTY` if total length is `0`).",
    constraints: "1 <= K <= 5000, sum of L_i <= 200000",
    examples: [
      { input: "3\n3 1 4 5\n3 1 3 4\n2 2 6", output: "1 1 2 3 4 4 5 6", explanation: "K-way merge via min-heap." },
    ],
    hints: [
      "Push the first element of every non-empty array as (value, listIdx, elemIdx) into a min-heap.",
      "Pop the smallest, print it, and push the next element from the same list.",
    ],
    editorial:
      "A min-heap of size at most `K` tracks the active head of each stream, merging `N` total items in `O(N log K)` time.",
    timeComplexity: "O(N log K)",
    spaceComplexity: "O(N + K)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <functional>
#include <iostream>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int k;
  if (!(cin >> k)) return 0;
  vector<vector<long long>> lists(k);
  using Node = tuple<long long, int, int>;
  priority_queue<Node, vector<Node>, greater<Node>> pq;
  for (int i = 0; i < k; ++i) {
    int len;
    cin >> len;
    lists[i].resize(len);
    for (int j = 0; j < len; ++j) cin >> lists[i][j];
    if (len > 0) pq.emplace(lists[i][0], i, 0);
  }
  if (pq.empty()) { cout << "EMPTY\\n"; return 0; }
  bool first = true;
  while (!pq.empty()) {
    auto [val, li, ei] = pq.top(); pq.pop();
    if (!first) cout << ' ';
    first = false;
    cout << val;
    if (ei + 1 < static_cast<int>(lists[li].size())) {
      pq.emplace(lists[li][ei + 1], li, ei + 1);
    }
  }
  cout << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "3\n3 1 4 5\n3 1 3 4\n2 2 6", expectedOutput: "1 1 2 3 4 4 5 6" },
      { input: "2\n0\n0", expectedOutput: "EMPTY" },
    ],
    hiddenCases: [
      { input: "1\n3 -5 0 5", expectedOutput: "-5 0 5" },
      { input: "3\n2 10 20\n0\n2 5 15", expectedOutput: "5 10 15 20" },
      { input: "2\n2 1 1\n2 1 1", expectedOutput: "1 1 1 1" },
      { input: "3\n1 9\n1 2\n1 5", expectedOutput: "2 5 9" },
    ],
  },
  {
    slug: "running-stream-median",
    title: "Dual-Heap Stream Median",
    difficulty: "HARD",
    topics: ["Heaps"],
    statement:
      "Process a stream of `N` integers `A[0..N-1]` one by one. After each arrival `i`, output `2 * median` of the elements seen so far (`0..i`) as an exact integer.",
    inputFormat: "First line contains `N`. Second line contains `N` integers.",
    outputFormat: "Print `N` space-separated values representing `2 * running_median` after each step.",
    constraints: "1 <= N <= 100000, -10^9 <= A[i] <= 10^9",
    examples: [
      { input: "4\n5 15 1 3", output: "10 20 10 8", explanation: "[5]->5(*2=10), [5,15]->10(*2=20), [1,5,15]->5(*2=10), [1,3,5,15]->4(*2=8)." },
    ],
    hints: [
      "Maintain a max-heap `lo` for the smaller half and a min-heap `hi` for the larger half.",
      "Keep invariant: lo.size() == hi.size() or lo.size() == hi.size() + 1.",
      "When lo.size() > hi.size(), 2*median = 2*lo.top(); else lo.top() + hi.top().",
    ],
    editorial:
      "Balancing two opposite heaps around the middle gives `O(log N)` insertion and `O(1)` median readout per element.",
    timeComplexity: "O(N log N)",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <functional>
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  priority_queue<long long> lo;
  priority_queue<long long, vector<long long>, greater<long long>> hi;
  for (int i = 0; i < n; ++i) {
    long long x;
    cin >> x;
    lo.push(x);
    hi.push(lo.top());
    lo.pop();
    if (hi.size() > lo.size()) {
      lo.push(hi.top());
      hi.pop();
    }
    if (i) cout << ' ';
    if (lo.size() > hi.size()) cout << lo.top() * 2LL;
    else cout << (lo.top() + hi.top());
  }
  cout << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "4\n5 15 1 3", expectedOutput: "10 20 10 8" },
      { input: "3\n2 4 6", expectedOutput: "4 6 8" },
    ],
    hiddenCases: [
      { input: "1\n-7", expectedOutput: "-14" },
      { input: "5\n1 1 1 1 1", expectedOutput: "2 2 2 2 2" },
      { input: "4\n10 2 8 4", expectedOutput: "20 12 16 12" },
      { input: "4\n-1 -2 -3 -4", expectedOutput: "-2 -3 -4 -5" },
    ],
  },
];
