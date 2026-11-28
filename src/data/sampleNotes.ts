import type { SampleNote } from '../types/study';

export const SAMPLE_LECTURE_NOTES: SampleNote[] = [
  {
    id: 'bio-cellular-respiration',
    course: 'BIO 101',
    title: 'Cellular Respiration & ATP Synthesis',
    content: `BIO 101 — Lecture 7: Cellular Respiration and Oxidative Phosphorylation

1. Overview of Cellular Respiration
Cellular respiration is the set of metabolic reactions that convert biochemical energy from nutrients—primarily glucose (C6H12O6)—into adenosine triphosphate (ATP), releasing carbon dioxide and water as byproducts. Overall equation: C6H12O6 + 6 O2 -> 6 CO2 + 6 H2O + ~30-32 ATP. It is an exergonic, redox-driven process where glucose is oxidized and oxygen is reduced.

2. Stage 1: Glycolysis (Cytosol)
- Occurs in the cytoplasm and does not require oxygen (anaerobic).
- Breaks one 6-carbon glucose molecule into two 3-carbon pyruvate molecules.
- Energy investment phase consumes 2 ATP; energy payoff phase produces 4 ATP and 2 NADH.
- Net yield per glucose: 2 net ATP (via substrate-level phosphorylation), 2 NADH, and 2 pyruvate.
- Key regulatory enzyme: Phosphofructokinase (PFK), inhibited by high ATP and citrate, activated by AMP.

3. Stage 2: Pyruvate Oxidation & Citric Acid Cycle (Mitochondrial Matrix)
- Before entering the Krebs cycle, pyruvate is transported into the mitochondrial matrix and oxidized by the pyruvate dehydrogenase complex into acetyl-CoA, releasing CO2 and generating NADH.
- The Citric Acid Cycle (Krebs Cycle) completely oxidizes acetyl-CoA into CO2.
- Per glucose (2 turns of the cycle): yields 2 ATP (or GTP), 6 NADH, 2 FADH2, and 4 CO2.

4. Stage 3: Electron Transport Chain & Chemiosmosis (Inner Mitochondrial Membrane)
- NADH and FADH2 donate high-energy electrons to protein complexes (Complexes I–IV) embedded in the inner mitochondrial membrane (cristae).
- Oxygen acts as the final electron acceptor at Complex IV, combining with electrons and protons to form H2O. Without O2, the chain backs up.
- Electron flow drives active transport of H+ ions from the matrix into the intermembrane space, establishing an electrochemical proton gradient (proton-motive force).
- ATP Synthase uses the passive flow of H+ ions back into the matrix (chemiosmosis) to phosphorylate ADP into ATP, producing ~26-28 ATP per glucose.

5. Fermentation (Anaerobic Alternative)
- When oxygen is absent, cells regenerate NAD+ from NADH so glycolysis can continue producing 2 ATP per glucose.
- Lactic acid fermentation (human muscle cells, certain bacteria) reduces pyruvate directly to lactate.
- Alcohol fermentation (yeast) converts pyruvate to acetaldehyde (releasing CO2) and then ethanol.`
  },
  {
    id: 'econ-monetary-policy',
    course: 'ECON 202',
    title: 'Monetary Policy & Central Banking',
    content: `ECON 202 — Lecture 11: Central Banking, Money Supply, and Monetary Policy

1. Functions of Money and Monetary Aggregates
Money serves three primary functions: medium of exchange, unit of account, and store of value. Central banks track liquidity using monetary aggregates:
- M1: Currency in circulation, traveler's checks, and demand deposits (checking accounts). Highest liquidity.
- M2: All of M1 plus savings deposits, money market mutual funds, and small-denomination time deposits.

2. Fractional Reserve Banking & Money Multiplier
Commercial banks hold only a fraction of deposits as reserves (required reserves + excess reserves) and lend out the rest. When a bank loans out excess reserves, those funds are deposited elsewhere, creating new demand deposits.
- Reserve Requirement Ratio (rr): Minimum fraction of deposits banks must hold.
- Simple Money Multiplier = 1 / rr. If rr = 10% (0.10), the maximum deposit multiplier is 10, meaning a $1,000 injection of new reserves can expand the money supply by up to $10,000 (assuming no cash leakage or excess reserve hoarding).

3. Tools of Monetary Policy (Federal Reserve)
- Open Market Operations (OMO): The most frequently used tool. Buying government bonds injects reserves into the banking system, increasing the money supply and lowering the federal funds rate. Selling bonds drains reserves, reducing the money supply and raising interest rates.
- Discount Rate: The interest rate the central bank charges commercial banks for short-term emergency loans. Lowering it encourages borrowing and expands liquidity.
- Interest on Reserve Balances (IORB): Paying banks interest on reserves held at the central bank sets a floor under short-term market interest rates.

4. Expansionary vs. Contractionary Policy
- Expansionary Monetary Policy (used during recessions/output gaps): Central bank increases money supply -> nominal and real interest rates fall -> business investment (I) and consumer durable spending (C) rise -> Aggregate Demand (AD) shifts right -> higher output and employment.
- Contractionary Monetary Policy (used to fight high inflation): Central bank decreases money supply -> interest rates rise -> borrowing and investment slow down -> Aggregate Demand (AD) shifts left -> inflationary pressure cools.

5. The Taylor Rule & Policy Lags
Monetary policy operates with inside lags (recognition lag) and outside lags (6–18 months for rate changes to affect real GDP and inflation). The Taylor Rule provides a benchmark formula linking the target federal funds rate to the inflation gap and the output gap.`
  },
  {
    id: 'cs-binary-trees',
    course: 'CS 210',
    title: 'Binary Search Trees & Tree Traversals',
    content: `CS 210 — Lecture 9: Binary Search Trees, Traversals, and Balancing

1. Tree Terminology and Binary Tree Properties
A tree is a hierarchical acyclic connected graph consisting of nodes connected by directed edges. The topmost node is the root; nodes with no children are leaves.
- Depth of a node: Number of edges from the root to that node.
- Height of a tree: Number of edges on the longest path from the root to a leaf.
- A binary tree restricts each node to at most two children: left and right.

2. Binary Search Tree (BST) Invariant
A Binary Search Tree is a binary tree that maintains a strict ordering invariant for every node N:
- All keys in N's left subtree are strictly less than N.key.
- All keys in N's right subtree are strictly greater than N.key.
- Both left and right subtrees must themselves be valid BSTs.

3. Core BST Operations & Time Complexity
- Search, Insert, Delete: Average-case time complexity is O(log n) when the tree is balanced because each comparison discards half of the remaining tree.
- Worst-case time complexity is O(n) when keys are inserted in already-sorted order, causing the BST to degenerate into a linked list (skewed tree of height n - 1).
- Deletion has three cases: (1) Leaf node: remove directly; (2) One child: replace node with its child; (3) Two children: replace node with its in-order successor (minimum value in the right subtree) or in-order predecessor, then delete that duplicate node.

4. Depth-First & Breadth-First Traversals
- In-order (Left, Root, Right): Visits BST nodes in sorted ascending order. Crucial for validating a BST or extracting sorted keys in O(n) time.
- Pre-order (Root, Left, Right): Useful for serializing/copying a tree structure because the root is processed before subtrees.
- Post-order (Left, Right, Root): Useful for safely deleting/freeing nodes or evaluating expression trees from leaves upward.
- Level-order (Breadth-First Search): Uses a FIFO queue to visit nodes level by level from top to bottom.

5. Self-Balancing Trees (AVL & Red-Black)
To guarantee O(log n) worst-case height, self-balancing BSTs enforce structural invariants via tree rotations:
- AVL Trees maintain a balance factor (height(left) - height(right)) in {-1, 0, +1} at every node, using single (LL, RR) and double (LR, RL) rotations.
- Red-Black Trees color nodes red or black and guarantee the longest path is at most twice the shortest path, offering faster insertions/deletions at the cost of slightly looser balance.`
  }
];
