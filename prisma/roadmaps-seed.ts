export interface RoadmapSeedItem {
  title: string;
  lessonMarkdown: string;
  problemSlug: string;
}

export interface RoadmapSeedSpec {
  slug: string;
  title: string;
  description: string;
  category: string;
  estimatedDays: number;
  orderIndex: number;
  items: RoadmapSeedItem[];
}

export const STUDY_ROADMAPS_SEED: RoadmapSeedSpec[] = [
  {
    slug: "complete-dsa-roadmap",
    title: "Complete DSA Roadmap",
    description:
      "End-to-end mastery across arrays, hashing, linear structures, trees, graphs, dynamic programming, bitmasks, tries, and heaps.",
    category: "Core Curriculum",
    estimatedDays: 60,
    orderIndex: 1,
    items: [
      {
        title: "1. Prefix & Subarray Patterns",
        lessonMarkdown: "Learn Kadane's state transition and prefix-suffix invariants to avoid O(N^2) scans.",
        problemSlug: "max-net-surge",
      },
      {
        title: "2. Hash Map Indexing",
        lessonMarkdown: "Replace nested pair scans with O(1) complement lookups.",
        problemSlug: "target-latency-pair",
      },
      {
        title: "3. Monotonic Stacks",
        lessonMarkdown: "Use decreasing/increasing stacks to resolve nearest greater or smaller boundaries in O(N).",
        problemSlug: "next-greater-spike",
      },
      {
        title: "4. Binary Search on Answer",
        lessonMarkdown: "Convert optimization thresholds into monotonic feasibility predicates.",
        problemSlug: "batch-throughput-koko",
      },
      {
        title: "5. Tree Traversals & Diameter",
        lessonMarkdown: "Combine level-order BFS with bottom-up post-order recursion.",
        problemSlug: "binary-tree-edge-diameter",
      },
      {
        title: "6. Shortest Paths & DAGs",
        lessonMarkdown: "Model weighted dependencies using Dijkstra and Kahn's topological sort.",
        problemSlug: "dijkstra-network-latency",
      },
      {
        title: "7. Classic Dynamic Programming",
        lessonMarkdown: "Define overlapping subproblems with clean base cases and space-compressed transitions.",
        problemSlug: "zero-one-knapsack-value",
      },
    ],
  },
  {
    slug: "30-days-of-coding",
    title: "30 Days of Coding",
    description:
      "Daily momentum sprint covering core patterns with crisp Easy and Medium milestones to build lasting problem-solving reflexes.",
    category: "Sprint",
    estimatedDays: 30,
    orderIndex: 2,
    items: [
      {
        title: "Day 1: Euclidean Alignment",
        lessonMarkdown: "Warm up with fast modular/divisor fundamentals.",
        problemSlug: "signal-harmonic-gcd",
      },
      {
        title: "Day 5: Cyclic Array Manipulation",
        lessonMarkdown: "Master in-place reversal tricks with O(1) extra memory.",
        problemSlug: "cyclic-ring-shift",
      },
      {
        title: "Day 10: String Compression & Sanitizing",
        lessonMarkdown: "Process linear character runs and sanitized two-pointer comparisons.",
        problemSlug: "run-length-packet-compression",
      },
      {
        title: "Day 15: Stack Delimiter Audits",
        lessonMarkdown: "Verify nested structures deterministically with LIFO stacks.",
        problemSlug: "bracket-syntax-validator",
      },
      {
        title: "Day 20: Sliding Window Spans",
        lessonMarkdown: "Track unique spans and fault-tolerant windows in single passes.",
        problemSlug: "longest-unique-char-span",
      },
      {
        title: "Day 25: Greedy Interval Packing",
        lessonMarkdown: "Sort by end-times to maximize non-overlapping schedules.",
        problemSlug: "non-overlapping-slots",
      },
      {
        title: "Day 30: Heap Top-K Selection",
        lessonMarkdown: "Maintain bounded min-heaps over live data streams.",
        problemSlug: "kth-largest-in-stream",
      },
    ],
  },
  {
    slug: "75-day-interview-prep",
    title: "75-Day Interview Preparation",
    description:
      "High-signal technical interview patterns curated for software engineering loops: sliding windows, two pointers, trees, graphs, and DP.",
    category: "Interviews",
    estimatedDays: 75,
    orderIndex: 3,
    items: [
      {
        title: "Pattern 1: Product Except Self",
        lessonMarkdown: "Compute prefix and suffix products without division.",
        problemSlug: "array-selfless-product",
      },
      {
        title: "Pattern 2: Anagram Bucketing",
        lessonMarkdown: "Design canonical hashing signatures for string equivalence classes.",
        problemSlug: "anagram-signature-groups",
      },
      {
        title: "Pattern 3: 3Sum & Two Pointers",
        lessonMarkdown: "Deduplicate sorted triplets with opposite-end pointer convergence.",
        problemSlug: "three-sum-zero-triplets",
      },
      {
        title: "Pattern 4: LRU Cache Architecture",
        lessonMarkdown: "Combine doubly linked lists and hash maps for O(1) eviction.",
        problemSlug: "lru-cache-simulator",
      },
      {
        title: "Pattern 5: BST Invariant & Kth Order",
        lessonMarkdown: "Use bounded DFS and iterative inorder traversal.",
        problemSlug: "validate-bst-invariant",
      },
      {
        title: "Pattern 6: Minimum Covering Window",
        lessonMarkdown: "Expand and contract character frequency windows cleanly.",
        problemSlug: "minimum-cover-substring",
      },
      {
        title: "Pattern 7: Merge K Sorted Streams",
        lessonMarkdown: "Orchestrate multi-stream merging with a min-heap.",
        problemSlug: "merge-k-sorted-logs",
      },
    ],
  },
  {
    slug: "cpp-mastery",
    title: "C++ Mastery",
    description:
      "Sharpen modern C++17/20/23 STL proficiency: fast I/O, iterators, custom comparators, std::list splicing, priority_queue, and bitsets.",
    category: "Language Track",
    estimatedDays: 21,
    orderIndex: 4,
    items: [
      {
        title: "1. Fast Numeric & 128-bit Arithmetic",
        lessonMarkdown: "Prevent overflow in modular exponentiation using __int128 and std::gcd.",
        problemSlug: "obsidian-modular-power",
      },
      {
        title: "2. Custom STL Comparators",
        lessonMarkdown: "Craft strict weak orderings for string concatenation problems.",
        problemSlug: "largest-concatenated-id",
      },
      {
        title: "3. std::deque Sliding Maxima",
        lessonMarkdown: "Use monotonic deques for O(N) window extrema.",
        problemSlug: "deque-window-maxima",
      },
      {
        title: "4. std::list Splice & Iterators",
        lessonMarkdown: "Transfer nodes in O(1) without invalidating iterators.",
        problemSlug: "lru-cache-simulator",
      },
      {
        title: "5. STL Lower/Upper Bound",
        lessonMarkdown: "Combine std::lower_bound with patience sorting for O(N log N) LIS.",
        problemSlug: "longest-increasing-subseq-nlogn",
      },
      {
        title: "6. Bitwise Manipulation & Popcounts",
        lessonMarkdown: "Leverage bitwise shifts and masks efficiently.",
        problemSlug: "triple-except-one",
      },
    ],
  },
  {
    slug: "dp-mastery",
    title: "Dynamic Programming Mastery",
    description:
      "From 1D linear recurrences and knapsack capacities to string edit distances, tree DP, and trie-assisted segmentation.",
    category: "Deep Dive",
    estimatedDays: 28,
    orderIndex: 5,
    items: [
      {
        title: "1. House-Robber Recurrence",
        lessonMarkdown: "Model include-vs-exclude transitions in O(1) space.",
        problemSlug: "non-adjacent-server-robber",
      },
      {
        title: "2. Unbounded Coin Change",
        lessonMarkdown: "Iterate target sums bottom-up to minimize token counts.",
        problemSlug: "min-coin-denominations",
      },
      {
        title: "3. 0/1 Capacity Knapsack",
        lessonMarkdown: "Iterate capacity backward to enforce single-use item constraints.",
        problemSlug: "zero-one-knapsack-value",
      },
      {
        title: "4. Patience Sorting LIS",
        lessonMarkdown: "Optimize O(N^2) LIS to O(N log N) via binary search on tails.",
        problemSlug: "longest-increasing-subseq-nlogn",
      },
      {
        title: "5. 2D String Edit Distance",
        lessonMarkdown: "Align two strings using insert, delete, and replace transitions.",
        problemSlug: "levenshtein-edit-cost",
      },
      {
        title: "6. Tree Arch Max Path Sum",
        lessonMarkdown: "Propagate single-branch gains upward while maximizing arch paths globally.",
        problemSlug: "binary-tree-max-path-sum",
      },
      {
        title: "7. Trie-Guided Word Break",
        lessonMarkdown: "Eliminate substring slicing overhead by walking a dictionary Trie.",
        problemSlug: "word-break-trie-dp",
      },
    ],
  },
  {
    slug: "graph-algorithms",
    title: "Graph Algorithms",
    description:
      "Master flood-fill traversal, topological sorting, bipartiteness checks, shortest paths, LCA binary lifting, and minimum spanning trees.",
    category: "Deep Dive",
    estimatedDays: 25,
    orderIndex: 6,
    items: [
      {
        title: "1. Grid Flood-Fill BFS",
        lessonMarkdown: "Count connected components safely using iterative BFS.",
        problemSlug: "connected-cluster-islands",
      },
      {
        title: "2. Bipartite 2-Coloring",
        lessonMarkdown: "Detect odd-length cycles across disconnected components.",
        problemSlug: "bipartite-partition-audit",
      },
      {
        title: "3. Lexicographical Kahn's Sort",
        lessonMarkdown: "Combine topological dependencies with a min-heap.",
        problemSlug: "dag-dependency-order",
      },
      {
        title: "4. Dijkstra Shortest Paths",
        lessonMarkdown: "Compute non-negative weighted distances with lazy heap deletion.",
        problemSlug: "dijkstra-network-latency",
      },
      {
        title: "5. Tree Binary Lifting LCA",
        lessonMarkdown: "Answer ancestor queries in O(log N) after O(N log N) preprocessing.",
        problemSlug: "binary-tree-lca-queries",
      },
      {
        title: "6. Kruskal Minimum Spanning Tree",
        lessonMarkdown: "Use Disjoint Set Union with path compression to minimize network cost.",
        problemSlug: "kruskal-backbone-mst",
      },
    ],
  },
  {
    slug: "placement-preparation",
    title: "Placement Preparation",
    description:
      "Focused campus and industry hiring preparation covering arrays, linked lists, stacks, binary search, trees, and practical greedy problems.",
    category: "Career Track",
    estimatedDays: 45,
    orderIndex: 7,
    items: [
      {
        title: "1. Missing Positive Cyclic Sort",
        lessonMarkdown: "Place elements in-place at index val - 1 to detect the first gap.",
        problemSlug: "smallest-missing-slot",
      },
      {
        title: "2. Floyd Cycle Entry Detection",
        lessonMarkdown: "Locate cycle origins in linked nodes using slow/fast pointers.",
        problemSlug: "linked-chain-cycle-entry",
      },
      {
        title: "3. K-Group Linked Reversal",
        lessonMarkdown: "Rewire linked list pointers in bounded blocks cleanly.",
        problemSlug: "linked-k-group-reverse",
      },
      {
        title: "4. Rotated Array Binary Search",
        lessonMarkdown: "Identify sorted halves on rotated buffers in O(log N).",
        problemSlug: "rotated-ring-lookup",
      },
      {
        title: "5. Histogram Largest Rectangle",
        lessonMarkdown: "Apply monotonic stacks to compute area bounds in linear time.",
        problemSlug: "histogram-max-rectangle",
      },
      {
        title: "6. Trapped Rainwater Two Pointers",
        lessonMarkdown: "Track prefix/suffix elevation envelopes in O(1) space.",
        problemSlug: "trapped-rain-elevation",
      },
    ],
  },
  {
    slug: "competitive-programming",
    title: "Competitive Programming",
    description:
      "High-tempo contest techniques: number theory, KMP/Booth string algorithms, Fenwick trees, bitmask pruning, dual heaps, and binary search.",
    category: "Competitive",
    estimatedDays: 40,
    orderIndex: 8,
    items: [
      {
        title: "1. Sieve & Totient Arithmetic",
        lessonMarkdown: "Precompute prime tables and Euler totient factorizations.",
        problemSlug: "euler-coprime-firewall",
      },
      {
        title: "2. KMP Prefix Function",
        lessonMarkdown: "Match overlapping signatures in strict linear time.",
        problemSlug: "kmp-signature-scanner",
      },
      {
        title: "3. Duval/Booth Minimal Rotation",
        lessonMarkdown: "Compute lexicographically smallest cyclic shift in O(N).",
        problemSlug: "cyclic-string-rotations-min",
      },
      {
        title: "4. Fenwick Tree Inversions",
        lessonMarkdown: "Combine coordinate compression with BIT suffix queries.",
        problemSlug: "count-smaller-after-self",
      },
      {
        title: "5. Binary Trie Maximum XOR",
        lessonMarkdown: "Walk opposite MSB branches to maximize bitwise XOR pairs.",
        problemSlug: "maximum-xor-pair",
      },
      {
        title: "6. Dual-Heap Running Median",
        lessonMarkdown: "Balance min-heap and max-heap sizes for O(log N) stream medians.",
        problemSlug: "running-stream-median",
      },
    ],
  },
];
