import type { ProblemSeedSpec } from "./types";

export const BATCH_4_PROBLEMS: ProblemSeedSpec[] = [
  // =========================================================================
  // GRAPHS (5)
  // =========================================================================
  {
    slug: "connected-cluster-islands",
    title: "Cluster Component Count",
    difficulty: "EASY",
    topics: ["Graphs"],
    statement:
      "An `R x C` grid represents active server racks (`1`) and offline racks (`0`). Two active racks belong to the same cluster if connected horizontally or vertically. Count the number of distinct active clusters.",
    inputFormat: "First line has `R` and `C`. Next `R` lines each contain a binary string of length `C`.",
    outputFormat: "Print the total number of active clusters.",
    constraints: "1 <= R, C <= 500",
    examples: [
      { input: "4 5\n11110\n11010\n11000\n00000", output: "1", explanation: "All 1s form one connected component." },
      { input: "4 5\n11000\n11000\n00100\n00011", output: "3", explanation: "Three disconnected clusters." },
    ],
    hints: [
      "Iterate over every cell (r, c).",
      "Whenever grid[r][c] == '1', increment count and flood-fill (BFS or iterative DFS) all connected '1's to '0'.",
      "Iterative BFS avoids recursion stack overflow on 500x500 grids.",
    ],
    editorial:
      "Standard grid BFS flood-fill visits every cell O(1) times, counting connected components in `O(R * C)` time.",
    timeComplexity: "O(R * C)",
    spaceComplexity: "O(R * C)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <queue>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int r, c;
  if (!(cin >> r >> c)) return 0;
  vector<string> g(r);
  for (int i = 0; i < r; ++i) cin >> g[i];
  int ans = 0;
  static const int dr[4] = {-1, 1, 0, 0};
  static const int dc[4] = {0, 0, -1, 1};
  for (int i = 0; i < r; ++i) {
    for (int j = 0; j < c; ++j) {
      if (g[i][j] != '1') continue;
      ++ans;
      queue<pair<int, int>> q;
      q.emplace(i, j);
      g[i][j] = '0';
      while (!q.empty()) {
        auto [cr, cc] = q.front(); q.pop();
        for (int d = 0; d < 4; ++d) {
          int nr = cr + dr[d], nc = cc + dc[d];
          if (nr >= 0 && nr < r && nc >= 0 && nc < c && g[nr][nc] == '1') {
            g[nr][nc] = '0';
            q.emplace(nr, nc);
          }
        }
      }
    }
  }
  cout << ans << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "4 5\n11110\n11010\n11000\n00000", expectedOutput: "1" },
      { input: "4 5\n11000\n11000\n00100\n00011", expectedOutput: "3" },
    ],
    hiddenCases: [
      { input: "1 1\n0", expectedOutput: "0" },
      { input: "1 1\n1", expectedOutput: "1" },
      { input: "3 3\n101\n010\n101", expectedOutput: "5" },
      { input: "2 4\n1010\n0101", expectedOutput: "4" },
    ],
  },
  {
    slug: "dag-dependency-order",
    title: "Lexicographical Build Order",
    difficulty: "MEDIUM",
    topics: ["Graphs", "Heaps"],
    statement:
      "`N` build targets (`1..N`) have `M` directed dependencies `u v` (meaning `u` must build before `v`). Output the lexicographically smallest valid topological build order, or `-1` if a cyclic dependency exists.",
    inputFormat: "First line contains `N` and `M`. Next `M` lines each contain `u v`.",
    outputFormat: "Print `N` space-separated target IDs, or `-1`.",
    constraints: "1 <= N <= 100000, 0 <= M <= 200000",
    examples: [
      { input: "4 3\n1 3\n2 3\n3 4", output: "1 2 3 4", explanation: "Both 1 and 2 start ready; pick smallest ID 1 first." },
      { input: "2 2\n1 2\n2 1", output: "-1", explanation: "Cycle prevents valid build order." },
    ],
    hints: [
      "Use Kahn's topological sort algorithm with in-degree counts.",
      "Replace the standard FIFO queue with a min-heap (priority_queue with greater<int>).",
      "If fewer than N nodes are emitted, a cycle exists.",
    ],
    editorial:
      "Kahn's algorithm driven by a min-heap always picks the smallest available zero-indegree node in `O((N + M) log N)` time.",
    timeComplexity: "O((N + M) log N)",
    spaceComplexity: "O(N + M)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <functional>
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n, m;
  if (!(cin >> n >> m)) return 0;
  vector<vector<int>> adj(n + 1);
  vector<int> indeg(n + 1, 0);
  for (int i = 0; i < m; ++i) {
    int u, v;
    cin >> u >> v;
    adj[u].push_back(v);
    ++indeg[v];
  }
  priority_queue<int, vector<int>, greater<int>> pq;
  for (int i = 1; i <= n; ++i) if (indeg[i] == 0) pq.push(i);
  vector<int> order;
  order.reserve(n);
  while (!pq.empty()) {
    int u = pq.top(); pq.pop();
    order.push_back(u);
    for (int v : adj[u]) if (--indeg[v] == 0) pq.push(v);
  }
  if (static_cast<int>(order.size()) != n) {
    cout << -1 << "\\n";
    return 0;
  }
  for (int i = 0; i < n; ++i) {
    if (i) cout << ' ';
    cout << order[i];
  }
  cout << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "4 3\n1 3\n2 3\n3 4", expectedOutput: "1 2 3 4" },
      { input: "2 2\n1 2\n2 1", expectedOutput: "-1" },
    ],
    hiddenCases: [
      { input: "3 0", expectedOutput: "1 2 3" },
      { input: "4 2\n4 2\n3 1", expectedOutput: "3 1 4 2" },
      { input: "3 3\n1 2\n2 3\n3 1", expectedOutput: "-1" },
      { input: "1 0", expectedOutput: "1" },
    ],
  },
  {
    slug: "dijkstra-network-latency",
    title: "Minimum Latency Shortest Paths",
    difficulty: "MEDIUM",
    topics: ["Graphs", "Heaps"],
    statement:
      "A directed network has `N` servers (`1..N`) and `M` links `(u, v, w)` with non-negative latency `w`. Compute the shortest latency from server `1` to every server `1..N`, printing `-1` for unreachable nodes.",
    inputFormat: "First line has `N` and `M`. Next `M` lines have `u v w`.",
    outputFormat: "Print `N` space-separated minimum latencies.",
    constraints: "1 <= N <= 100000, 0 <= M <= 200000, 0 <= w <= 10^9",
    examples: [
      { input: "4 4\n1 2 4\n1 3 1\n3 2 2\n2 4 5", output: "0 3 1 8", explanation: "1->3->2->4 has total latency 1+2+5=8." },
    ],
    hints: [
      "Use Dijkstra's algorithm with a min-priority queue of (distance, node).",
      "Skip stale queue entries where d > dist[u].",
      "Use 64-bit integers since path sums can exceed 32-bit int.",
    ],
    editorial:
      "Standard lazy-deletion Dijkstra computes all single-source shortest paths from node `1` in `O((N + M) log N)` time.",
    timeComplexity: "O((N + M) log N)",
    spaceComplexity: "O(N + M)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <climits>
#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n, m;
  if (!(cin >> n >> m)) return 0;
  vector<vector<pair<int, long long>>> adj(n + 1);
  for (int i = 0; i < m; ++i) {
    int u, v;
    long long w;
    cin >> u >> v >> w;
    adj[u].emplace_back(v, w);
  }
  const long long INF = LLONG_MAX / 4;
  vector<long long> dist(n + 1, INF);
  dist[1] = 0;
  using P = pair<long long, int>;
  priority_queue<P, vector<P>, greater<P>> pq;
  pq.emplace(0, 1);
  while (!pq.empty()) {
    auto [d, u] = pq.top(); pq.pop();
    if (d > dist[u]) continue;
    for (auto [v, w] : adj[u]) {
      if (d + w < dist[v]) {
        dist[v] = d + w;
        pq.emplace(dist[v], v);
      }
    }
  }
  for (int i = 1; i <= n; ++i) {
    if (i > 1) cout << ' ';
    cout << (dist[i] >= INF ? -1 : dist[i]);
  }
  cout << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "4 4\n1 2 4\n1 3 1\n3 2 2\n2 4 5", expectedOutput: "0 3 1 8" },
      { input: "3 1\n2 3 5", expectedOutput: "0 -1 -1" },
    ],
    hiddenCases: [
      { input: "1 0", expectedOutput: "0" },
      { input: "3 3\n1 2 0\n2 3 0\n1 3 5", expectedOutput: "0 0 0" },
      { input: "3 2\n1 2 1000000000\n2 3 1000000000", expectedOutput: "0 1000000000 2000000000" },
      { input: "4 3\n1 4 10\n1 2 2\n2 4 3", expectedOutput: "0 2 -1 5" },
    ],
  },
  {
    slug: "bipartite-partition-audit",
    title: "Two-Zone Graph Coloring",
    difficulty: "MEDIUM",
    topics: ["Graphs"],
    statement:
      "Given an undirected graph with `N` vertices (`1..N`) and `M` edges, determine whether its vertices can be partitioned into 2 independent zones so every edge connects two different zones.",
    inputFormat: "First line has `N` and `M`. Next `M` lines have undirected edge `u v`.",
    outputFormat: "Print `BIPARTITE` or `CONFLICT`.",
    constraints: "1 <= N <= 100000, 0 <= M <= 200000",
    examples: [
      { input: "4 4\n1 2\n2 3\n3 4\n4 1", output: "BIPARTITE", explanation: "Even cycle of length 4 is 2-colorable." },
      { input: "3 3\n1 2\n2 3\n3 1", output: "CONFLICT", explanation: "Odd cycle of length 3 fails 2-coloring." },
    ],
    hints: [
      "Run BFS from every uncolored vertex (the graph may be disconnected).",
      "Color neighbors with 1 - color[u].",
      "If any edge connects two same-colored nodes, print CONFLICT.",
    ],
    editorial:
      "BFS 2-coloring across all connected components checks bipartiteness in `O(N + M)` time.",
    timeComplexity: "O(N + M)",
    spaceComplexity: "O(N + M)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n, m;
  if (!(cin >> n >> m)) return 0;
  vector<vector<int>> adj(n + 1);
  for (int i = 0; i < m; ++i) {
    int u, v;
    cin >> u >> v;
    adj[u].push_back(v);
    adj[v].push_back(u);
  }
  vector<int> color(n + 1, -1);
  for (int i = 1; i <= n; ++i) {
    if (color[i] != -1) continue;
    color[i] = 0;
    queue<int> q;
    q.push(i);
    while (!q.empty()) {
      int u = q.front(); q.pop();
      for (int v : adj[u]) {
        if (color[v] == -1) {
          color[v] = 1 - color[u];
          q.push(v);
        } else if (color[v] == color[u]) {
          cout << "CONFLICT\\n";
          return 0;
        }
      }
    }
  }
  cout << "BIPARTITE\\n";
  return 0;
}`,
    publicCases: [
      { input: "4 4\n1 2\n2 3\n3 4\n4 1", expectedOutput: "BIPARTITE" },
      { input: "3 3\n1 2\n2 3\n3 1", expectedOutput: "CONFLICT" },
    ],
    hiddenCases: [
      { input: "1 0", expectedOutput: "BIPARTITE" },
      { input: "2 1\n1 1", expectedOutput: "CONFLICT" },
      { input: "5 3\n1 2\n3 4\n4 5", expectedOutput: "BIPARTITE" },
      { input: "6 5\n1 2\n3 4\n4 5\n5 3\n2 6", expectedOutput: "CONFLICT" },
    ],
  },
  {
    slug: "kruskal-backbone-mst",
    title: "Minimum Fiber Backbone MST",
    difficulty: "HARD",
    topics: ["Graphs", "Greedy Algorithms"],
    statement:
      "Connect all `N` data centers (`1..N`) using a subset of `M` bidirectional fiber links `(u, v, cost)` with minimum total cost. Output the minimum spanning tree cost, or `DISCONNECTED` if not all centers can be connected.",
    inputFormat: "First line has `N` and `M`. Next `M` lines have `u v cost`.",
    outputFormat: "Print the minimum total MST cost, or `DISCONNECTED`.",
    constraints: "1 <= N <= 100000, 0 <= M <= 200000, 0 <= cost <= 10^9",
    examples: [
      { input: "4 5\n1 2 1\n2 3 2\n3 4 3\n1 4 10\n2 4 4", output: "6", explanation: "Edges (1,2,1), (2,3,2), (3,4,3) connect all 4 nodes for cost 6." },
    ],
    hints: [
      "Sort all edges ascending by cost.",
      "Use Disjoint Set Union (Union-Find) with path compression and union by size.",
      "Add edge if find(u) != find(v); verify usedEdges == N - 1.",
    ],
    editorial:
      "Kruskal's algorithm greedily merges disjoint components in ascending cost order in `O(M log M)` time.",
    timeComplexity: "O(M log M)",
    spaceComplexity: "O(N + M)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

struct Edge { int u, v; long long w; };

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n, m;
  if (!(cin >> n >> m)) return 0;
  vector<Edge> edges(m);
  for (int i = 0; i < m; ++i) cin >> edges[i].u >> edges[i].v >> edges[i].w;
  sort(edges.begin(), edges.end(), [](const Edge& a, const Edge& b) { return a.w < b.w; });
  vector<int> p(n + 1), sz(n + 1, 1);
  iota(p.begin(), p.end(), 0);
  auto find = [&](auto& self, int x) -> int {
    return p[x] == x ? x : p[x] = self(self, p[x]);
  };
  long long cost = 0;
  int used = 0;
  for (const auto& e : edges) {
    int a = find(find, e.u), b = find(find, e.v);
    if (a != b) {
      if (sz[a] < sz[b]) swap(a, b);
      p[b] = a;
      sz[a] += sz[b];
      cost += e.w;
      ++used;
    }
  }
  if (used != n - 1) cout << "DISCONNECTED\\n";
  else cout << cost << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "4 5\n1 2 1\n2 3 2\n3 4 3\n1 4 10\n2 4 4", expectedOutput: "6" },
      { input: "3 1\n1 2 5", expectedOutput: "DISCONNECTED" },
    ],
    hiddenCases: [
      { input: "1 0", expectedOutput: "0" },
      { input: "3 3\n1 2 5\n2 3 5\n1 3 1", expectedOutput: "6" },
      { input: "4 3\n1 2 1000000000\n2 3 1000000000\n3 4 1000000000", expectedOutput: "3000000000" },
      { input: "4 2\n1 2 3\n3 4 4", expectedOutput: "DISCONNECTED" },
    ],
  },

  // =========================================================================
  // DYNAMIC PROGRAMMING (5)
  // =========================================================================
  {
    slug: "non-adjacent-server-robber",
    title: "Non-Adjacent Server Harvest",
    difficulty: "EASY",
    topics: ["Dynamic Programming"],
    statement:
      "`N` servers in a row yield compute credits `A[0..N-1]`, but activating two adjacent servers triggers an interlock trip. Find the maximum total credits obtainable without activating adjacent servers.",
    inputFormat: "First line contains `N`. Second line contains `N` non-negative integers.",
    outputFormat: "Print the maximum non-adjacent sum.",
    constraints: "1 <= N <= 200000, 0 <= A[i] <= 10^9",
    examples: [
      { input: "5\n2 7 9 3 1", output: "12", explanation: "Pick 2 + 9 + 1 = 12." },
    ],
    hints: [
      "At index i, either skip A[i] (take dp[i - 1]) or take A[i] + dp[i - 2].",
      "Only the last two DP values are needed, reducing space to O(1).",
    ],
    editorial:
      "Track `prev2` and `prev1`: `cur = max(prev1, prev2 + A[i])` across `0..N-1` in O(N) time and O(1) space.",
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
  long long prev2 = 0, prev1 = 0;
  for (int i = 0; i < n; ++i) {
    long long x;
    cin >> x;
    long long cur = max(prev1, prev2 + x);
    prev2 = prev1;
    prev1 = cur;
  }
  cout << prev1 << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "5\n2 7 9 3 1", expectedOutput: "12" },
      { input: "4\n1 2 3 1", expectedOutput: "4" },
    ],
    hiddenCases: [
      { input: "1\n10", expectedOutput: "10" },
      { input: "2\n5 10", expectedOutput: "10" },
      { input: "4\n0 0 0 0", expectedOutput: "0" },
      { input: "4\n100 1 1 100", expectedOutput: "200" },
    ],
  },
  {
    slug: "min-coin-denominations",
    title: "Minimum Token Denominations",
    difficulty: "MEDIUM",
    topics: ["Dynamic Programming"],
    statement:
      "Given `N` unlimited coin denominations `C[0..N-1]` and a target amount `S`, compute the fewest coins needed to sum to `S`, or `-1` if `S` cannot be formed.",
    inputFormat: "First line has `N` and `S`. Second line has `N` positive integers `C[i]`.",
    outputFormat: "Print the minimum coin count, or `-1`.",
    constraints: "1 <= N <= 50, 0 <= S <= 50000, 1 <= C[i] <= 50000",
    examples: [
      { input: "3 11\n1 2 5", output: "3", explanation: "11 = 5 + 5 + 1." },
      { input: "1 3\n2", output: "-1", explanation: "Cannot form 3 using only 2s." },
    ],
    hints: [
      "Let dp[x] be the minimum coins required to form sum x, initialized to INF except dp[0] = 0.",
      "For each sum x from 1 to S and coin c <= x, dp[x] = min(dp[x], dp[x - c] + 1).",
    ],
    editorial:
      "Classic unbounded bottom-up knapsack DP computes `dp[S]` in `O(N * S)` time.",
    timeComplexity: "O(N * S)",
    spaceComplexity: "O(S)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n, s;
  if (!(cin >> n >> s)) return 0;
  vector<int> c(n);
  for (int i = 0; i < n; ++i) cin >> c[i];
  const int INF = s + 1;
  vector<int> dp(s + 1, INF);
  dp[0] = 0;
  for (int x = 1; x <= s; ++x) {
    for (int coin : c) {
      if (coin <= x) dp[x] = min(dp[x], dp[x - coin] + 1);
    }
  }
  cout << (dp[s] > s ? -1 : dp[s]) << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "3 11\n1 2 5", expectedOutput: "3" },
      { input: "1 3\n2", expectedOutput: "-1" },
    ],
    hiddenCases: [
      { input: "2 0\n1 2", expectedOutput: "0" },
      { input: "3 6\n1 3 4", expectedOutput: "2" },
      { input: "2 7\n3 5", expectedOutput: "-1" },
      { input: "4 27\n2 5 10 1", expectedOutput: "4" },
    ],
  },
  {
    slug: "longest-increasing-subseq-nlogn",
    title: "Longest Strictly Increasing Chain",
    difficulty: "MEDIUM",
    topics: ["Dynamic Programming", "Binary Search"],
    statement:
      "Given `N` integers `A[0..N-1]`, find the length of the longest strictly increasing subsequence in `O(N log N)` time.",
    inputFormat: "First line contains `N`. Second line contains `N` integers.",
    outputFormat: "Print the LIS length.",
    constraints: "1 <= N <= 200000, -10^9 <= A[i] <= 10^9",
    examples: [
      { input: "8\n10 9 2 5 3 7 101 18", output: "4", explanation: "[2, 3, 7, 101] has length 4." },
    ],
    hints: [
      "Maintain tails[k] = smallest possible tail element of an increasing subsequence of length k + 1.",
      "Use lower_bound on tails for each A[i] since we want strictly increasing.",
      "Replace the first element >= A[i] or append if A[i] exceeds all tails.",
    ],
    editorial:
      "Patience-sorting tails array with `std::lower_bound` yields exact LIS length in `O(N log N)` time.",
    timeComplexity: "O(N log N)",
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
  if (!(cin >> n)) return 0;
  vector<long long> tails;
  for (int i = 0; i < n; ++i) {
    long long x;
    cin >> x;
    auto it = lower_bound(tails.begin(), tails.end(), x);
    if (it == tails.end()) tails.push_back(x);
    else *it = x;
  }
  cout << tails.size() << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "8\n10 9 2 5 3 7 101 18", expectedOutput: "4" },
      { input: "5\n7 7 7 7 7", expectedOutput: "1" },
    ],
    hiddenCases: [
      { input: "1\n-5", expectedOutput: "1" },
      { input: "5\n5 4 3 2 1", expectedOutput: "1" },
      { input: "5\n1 2 3 4 5", expectedOutput: "5" },
      { input: "6\n0 1 0 3 2 3", expectedOutput: "4" },
    ],
  },
  {
    slug: "zero-one-knapsack-value",
    title: "Capacity-Bounded Payload Value",
    difficulty: "MEDIUM",
    topics: ["Dynamic Programming"],
    statement:
      "`N` payload packets each have weight `w[i]` and priority value `v[i]`. Given capacity `W`, select a subset (at most once per item) maximizing total value without exceeding `W`.",
    inputFormat: "First line has `N` and `W`. Next `N` lines each contain `w[i] v[i]`.",
    outputFormat: "Print the maximum achievable total value.",
    constraints: "1 <= N <= 200, 1 <= W <= 20000, 1 <= w[i] <= W, 0 <= v[i] <= 10^6",
    examples: [
      { input: "3 4\n4 20\n2 12\n2 12", output: "24", explanation: "Pick items 2 and 3 for weight 4, value 24." },
    ],
    hints: [
      "Use a 1D DP array dp[0..W] initialized to 0.",
      "Iterate capacity c from W DOWN to w[i] so each item is used at most once.",
      "Update dp[c] = max(dp[c], dp[c - w[i]] + v[i]).",
    ],
    editorial:
      "Reverse-iterated 1D 0/1 knapsack uses `O(W)` space and `O(N * W)` time.",
    timeComplexity: "O(N * W)",
    spaceComplexity: "O(W)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n, cap;
  if (!(cin >> n >> cap)) return 0;
  vector<long long> dp(cap + 1, 0);
  for (int i = 0; i < n; ++i) {
    int w;
    long long v;
    cin >> w >> v;
    for (int c = cap; c >= w; --c) {
      dp[c] = max(dp[c], dp[c - w] + v);
    }
  }
  cout << dp[cap] << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "3 4\n4 20\n2 12\n2 12", expectedOutput: "24" },
      { input: "3 50\n10 60\n20 100\n30 120", expectedOutput: "220" },
    ],
    hiddenCases: [
      { input: "1 5\n5 10", expectedOutput: "10" },
      { input: "2 3\n2 10\n2 15", expectedOutput: "15" },
      { input: "4 7\n1 1\n3 4\n4 5\n5 7", expectedOutput: "9" },
      { input: "3 5\n3 100\n4 120\n2 50", expectedOutput: "150" },
    ],
  },
  {
    slug: "levenshtein-edit-cost",
    title: "Minimum Edit Distance",
    difficulty: "HARD",
    topics: ["Dynamic Programming", "Strings"],
    statement:
      "Given two strings `A` and `B`, find the minimum number of single-character operations (insert, delete, or replace) required to transform `A` into `B`.",
    inputFormat: "First line contains `A`. Second line contains `B`.",
    outputFormat: "Print the minimum Levenshtein edit distance.",
    constraints: "1 <= |A|, |B| <= 2000",
    examples: [
      { input: "horse\nros", output: "3", explanation: "horse -> rorse -> rose -> ros." },
      { input: "intention\nexecution", output: "5", explanation: "5 edits transform intention to execution." },
    ],
    hints: [
      "Let dp[i][j] be the edit distance between A[0..i-1] and B[0..j-1].",
      "If A[i-1] == B[j-1], dp[i][j] = dp[i-1][j-1].",
      "Otherwise 1 + min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]).",
    ],
    editorial:
      "Space-optimized Wagner-Fischer DP uses two rows of length `|B| + 1` in `O(|A| * |B|)` time and `O(|B|)` space.",
    timeComplexity: "O(|A| * |B|)",
    spaceComplexity: "O(|B|)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

int main() {
  string a, b;
  if (!(cin >> a >> b)) return 0;
  int n = static_cast<int>(a.size()), m = static_cast<int>(b.size());
  vector<int> prev(m + 1), cur(m + 1);
  iota(prev.begin(), prev.end(), 0);
  for (int i = 1; i <= n; ++i) {
    cur[0] = i;
    for (int j = 1; j <= m; ++j) {
      if (a[i - 1] == b[j - 1]) cur[j] = prev[j - 1];
      else cur[j] = 1 + min({prev[j], cur[j - 1], prev[j - 1]});
    }
    swap(prev, cur);
  }
  cout << prev[m] << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "horse\nros", expectedOutput: "3" },
      { input: "intention\nexecution", expectedOutput: "5" },
    ],
    hiddenCases: [
      { input: "abc\nabc", expectedOutput: "0" },
      { input: "a\nb", expectedOutput: "1" },
      { input: "kitten\nsitting", expectedOutput: "3" },
      { input: "abcd\nefgh", expectedOutput: "4" },
    ],
  },

  // =========================================================================
  // GREEDY ALGORITHMS (5)
  // =========================================================================
  {
    slug: "non-overlapping-slots",
    title: "Maximum Non-Overlapping Sessions",
    difficulty: "EASY",
    topics: ["Greedy Algorithms", "Sorting"],
    statement:
      "`N` jobs request interval `[S_i, E_i]` on a single compute node. Two jobs `[S_a, E_a]` and `[S_b, E_b]` can both run if `E_a <= S_b` or `E_b <= S_a`. Find the maximum number of compatible jobs.",
    inputFormat: "First line has `N`. Next `N` lines each contain `S_i E_i`.",
    outputFormat: "Print the maximum number of non-overlapping jobs.",
    constraints: "1 <= N <= 200000, -10^9 <= S_i < E_i <= 10^9",
    examples: [
      { input: "4\n1 3\n2 4\n3 5\n0 6", output: "2", explanation: "Schedule [1,3] and [3,5]." },
    ],
    hints: [
      "Sort intervals ascending by end time E_i.",
      "Always greedily select the earliest-ending interval compatible with lastEnd.",
    ],
    editorial:
      "Classic interval scheduling: sorting by `end` ascending and picking intervals with `start >= lastEnd` is provably optimal in `O(N log N)`.",
    timeComplexity: "O(N log N)",
    spaceComplexity: "O(N)",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <climits>
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int n;
  if (!(cin >> n)) return 0;
  vector<pair<long long, long long>> iv(n);
  for (int i = 0; i < n; ++i) cin >> iv[i].first >> iv[i].second;
  sort(iv.begin(), iv.end(), [](const auto& a, const auto& b) {
    return a.second < b.second;
  });
  long long lastEnd = LLONG_MIN;
  int cnt = 0;
  for (const auto& p : iv) {
    if (p.first >= lastEnd) {
      ++cnt;
      lastEnd = p.second;
    }
  }
  cout << cnt << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "4\n1 3\n2 4\n3 5\n0 6", expectedOutput: "2" },
      { input: "3\n1 2\n2 3\n3 4", expectedOutput: "3" },
    ],
    hiddenCases: [
      { input: "1\n0 10", expectedOutput: "1" },
      { input: "3\n1 10\n2 3\n4 5", expectedOutput: "2" },
      { input: "4\n-10 -5\n-5 0\n0 5\n-10 5", expectedOutput: "3" },
      { input: "3\n1 5\n1 5\n1 5", expectedOutput: "1" },
    ],
  },
  {
    slug: "min-jump-hops",
    title: "Minimum Hop Reachability",
    difficulty: "MEDIUM",
    topics: ["Greedy Algorithms", "Arrays"],
    statement:
      "You start at index `0` of an array `A[0..N-1]` where `A[i]` is the maximum forward jump length from `i`. Compute the minimum number of jumps to reach index `N - 1`, or `-1` if unreachable.",
    inputFormat: "First line has `N`. Second line has `N` non-negative integers.",
    outputFormat: "Print the minimum jumps, or `-1`.",
    constraints: "1 <= N <= 200000, 0 <= A[i] <= 10^6",
    examples: [
      { input: "5\n2 3 1 1 4", output: "2", explanation: "0 -> 1 -> 4." },
      { input: "5\n3 2 1 0 4", output: "-1", explanation: "Every path traps at index 3 with jump 0." },
    ],
    hints: [
      "Track farthest reachable index `farthest` and current jump boundary `curEnd`.",
      "When `i == curEnd` (and `i < N - 1`), increment jumps and set `curEnd = farthest`.",
      "If `curEnd` stops advancing (`farthest <= i`), return `-1`.",
    ],
    editorial:
      "BFS-level greedy sweep maintains `[0..curEnd]` in `O(N)` time and `O(1)` space.",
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
  if (!(cin >> n)) return 0;
  vector<int> a(n);
  for (int i = 0; i < n; ++i) cin >> a[i];
  if (n <= 1) { cout << 0 << "\\n"; return 0; }
  int jumps = 0, curEnd = 0, farthest = 0;
  for (int i = 0; i < n - 1; ++i) {
    farthest = max(farthest, i + a[i]);
    if (i == curEnd) {
      if (farthest <= i) { cout << -1 << "\\n"; return 0; }
      ++jumps;
      curEnd = farthest;
      if (curEnd >= n - 1) break;
    }
  }
  cout << (curEnd >= n - 1 ? jumps : -1) << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "5\n2 3 1 1 4", expectedOutput: "2" },
      { input: "5\n3 2 1 0 4", expectedOutput: "-1" },
    ],
    hiddenCases: [
      { input: "1\n0", expectedOutput: "0" },
      { input: "2\n0 5", expectedOutput: "-1" },
      { input: "4\n1 1 1 1", expectedOutput: "3" },
      { input: "6\n5 1 1 1 1 1", expectedOutput: "1" },
    ],
  },
  {
    slug: "simultaneous-rack-slots",
    title: "Peak Concurrent Jobs",
    difficulty: "MEDIUM",
    topics: ["Greedy Algorithms", "Sorting"],
    statement:
      "Given `N` jobs with half-open intervals `[S_i, E_i)`, find the minimum number of machines needed so all jobs run simultaneously without conflicts (a machine freed at `t` can start another job at `t`).",
    inputFormat: "First line has `N`. Next `N` lines contain `S_i E_i`.",
    outputFormat: "Print the minimum machine count.",
    constraints: "1 <= N <= 200000, 0 <= S_i < E_i <= 10^9",
    examples: [
      { input: "3\n0 30\n5 10\n15 20", output: "2", explanation: "At t=5, two jobs overlap; [5,10) frees before [15,20)." },
    ],
    hints: [
      "Separate start times and end times and sort both arrays.",
      "Sweep with two pointers: +1 machine for each start, -1 when an end <= start.",
      "Track the maximum active machine count.",
    ],
    editorial:
      "Sweep-line over sorted starts and ends computes peak overlap in `O(N log N)` time.",
    timeComplexity: "O(N log N)",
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
  if (!(cin >> n)) return 0;
  vector<long long> s(n), e(n);
  for (int i = 0; i < n; ++i) cin >> s[i] >> e[i];
  sort(s.begin(), s.end());
  sort(e.begin(), e.end());
  int i = 0, j = 0, cur = 0, best = 0;
  while (i < n) {
    if (s[i] < e[j]) { ++cur; best = max(best, cur); ++i; }
    else { --cur; ++j; }
  }
  cout << best << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "3\n0 30\n5 10\n15 20", expectedOutput: "2" },
      { input: "2\n7 10\n2 4", expectedOutput: "1" },
    ],
    hiddenCases: [
      { input: "1\n1 5", expectedOutput: "1" },
      { input: "3\n1 5\n5 10\n10 15", expectedOutput: "1" },
      { input: "4\n1 10\n2 9\n3 8\n4 7", expectedOutput: "4" },
      { input: "4\n1 4\n2 5\n4 6\n5 8", expectedOutput: "2" },
    ],
  },
  {
    slug: "partition-unique-labels",
    title: "Minimal Disjoint Label Spans",
    difficulty: "MEDIUM",
    topics: ["Greedy Algorithms", "Strings"],
    statement:
      "Given a lowercase string `S`, partition `S` into as many contiguous parts as possible so that each letter appears in at most one part. Print the lengths of the parts in order.",
    inputFormat: "A single lowercase string `S`.",
    outputFormat: "Print space-separated part lengths.",
    constraints: "1 <= |S| <= 200000",
    examples: [
      { input: "ababcbacadefegdehijhklij", output: "9 7 8", explanation: "ababcbaca | defegde | hijhklij." },
    ],
    hints: [
      "Precompute last[c] = rightmost index of character c in S.",
      "Maintain current partition end = max(end, last[S[i]]).",
      "Whenever i == end, close the partition and record its length.",
    ],
    editorial:
      "Two-pass greedy computes last occurrences in `O(N)` and closes each segment at `i == curEnd`.",
    timeComplexity: "O(N)",
    spaceComplexity: "O(1) auxiliary",
    referenceLanguage: "CPP20",
    referenceSolution: `#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
  string s;
  if (!(cin >> s)) return 0;
  int last[26] = {0};
  int n = static_cast<int>(s.size());
  for (int i = 0; i < n; ++i) last[s[i] - 'a'] = i;
  vector<int> ans;
  int start = 0, end = 0;
  for (int i = 0; i < n; ++i) {
    end = max(end, last[s[i] - 'a']);
    if (i == end) {
      ans.push_back(i - start + 1);
      start = i + 1;
    }
  }
  for (size_t i = 0; i < ans.size(); ++i) {
    if (i) cout << ' ';
    cout << ans[i];
  }
  cout << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "ababcbacadefegdehijhklij", expectedOutput: "9 7 8" },
      { input: "eccbbbbdec", expectedOutput: "10" },
    ],
    hiddenCases: [
      { input: "a", expectedOutput: "1" },
      { input: "abcd", expectedOutput: "1 1 1 1" },
      { input: "abca", expectedOutput: "4" },
      { input: "aabcc", expectedOutput: "2 1 2" },
    ],
  },
  {
    slug: "two-pass-bonus-candy",
    title: "Neighbor-Fair Priority Bonuses",
    difficulty: "HARD",
    topics: ["Greedy Algorithms", "Arrays"],
    statement:
      "`N` engineers stand in a line with performance scores `R[0..N-1]`. Every engineer receives at least `1` bonus token, and any engineer with a strictly higher score than an immediate neighbor must receive strictly more tokens than that neighbor. Find the minimum total bonus tokens required.",
    inputFormat: "First line contains `N`. Second line contains `N` integer scores.",
    outputFormat: "Print the minimum total tokens.",
    constraints: "1 <= N <= 200000, 0 <= R[i] <= 10^9",
    examples: [
      { input: "3\n1 0 2", output: "5", explanation: "Bonuses [2, 1, 2] total 5." },
      { input: "3\n1 2 2", output: "4", explanation: "Bonuses [1, 2, 1] total 4." },
    ],
    hints: [
      "Initialize an array B of size N filled with 1.",
      "Left-to-right pass: if R[i] > R[i - 1], set B[i] = B[i - 1] + 1.",
      "Right-to-left pass: if R[i] > R[i + 1], set B[i] = max(B[i], B[i + 1] + 1).",
    ],
    editorial:
      "Two greedy directional passes satisfy both left and right neighbor constraints simultaneously in `O(N)` time.",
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
  if (!(cin >> n)) return 0;
  vector<long long> r(n), b(n, 1);
  for (int i = 0; i < n; ++i) cin >> r[i];
  for (int i = 1; i < n; ++i) if (r[i] > r[i - 1]) b[i] = b[i - 1] + 1;
  for (int i = n - 2; i >= 0; --i) if (r[i] > r[i + 1]) b[i] = max(b[i], b[i + 1] + 1);
  long long total = 0;
  for (long long x : b) total += x;
  cout << total << "\\n";
  return 0;
}`,
    publicCases: [
      { input: "3\n1 0 2", expectedOutput: "5" },
      { input: "3\n1 2 2", expectedOutput: "4" },
    ],
    hiddenCases: [
      { input: "1\n10", expectedOutput: "1" },
      { input: "5\n1 2 3 4 5", expectedOutput: "15" },
      { input: "5\n5 4 3 2 1", expectedOutput: "15" },
      { input: "7\n1 3 2 2 1 2 1", expectedOutput: "10" },
    ],
  },
];
