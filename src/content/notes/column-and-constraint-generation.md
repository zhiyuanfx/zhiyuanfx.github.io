---
title: 'Benders-Dual Cuts and Column-and-Constraint Generation'
subtitle: 'Two master–subproblem methods for two-stage robust optimization'
date: 2026-11-29
keywords: ['Robust Optimization', 'Column-and-Constraint Generation', 'Benders Decomposition', 'Two-Stage Optimization']
highlight: 'Paper Notes'
---

A two-stage robust optimization problem asks for a decision made now that performs best in the worst case over a set of possible futures, given that a second decision can be made once the future is known. The problem has three nested levels, a minimum, a maximum, and another minimum, and it is NP-hard even when every piece of it is linear. Exact methods therefore work in rounds: a master problem proposes a first-stage decision, and a subproblem finds the worst future for that decision and reports back. [“Solving two-stage robust optimization problems using a column-and-constraint generation method”](https://www.sciencedirect.com/science/article/abs/pii/S0167637713000618) (Zeng and Zhao, 2013) compares two ways of reporting back. The **Benders-dual** method returns one linear inequality. **Column-and-constraint generation (C&CG)** returns the worst scenario itself, with its own copy of the second-stage variables and constraints. These notes write down both formulations, run both by hand on one small example, and explain why C&CG needs fewer rounds.

## The two-stage robust problem

The general problem studied in the paper is

<span id="eq:two-stage"></span>

$$
\begin{aligned}
\min_{\mathbf{y}}\ \ &\mathbf{c}^\top\mathbf{y}+\max_{u\in\mathcal{U}}\ \min_{\mathbf{x}\in\mathcal{F}(\mathbf{y},u)}\mathbf{b}^\top\mathbf{x}
\qquad\text{s.t.}\quad\mathbf{A}\mathbf{y}\geq\mathbf{d},\quad\mathbf{y}\in\mathbf{S_y},\\
&\text{where}\quad\mathcal{F}(\mathbf{y},u)=\{\mathbf{x}\in\mathbf{S_x}:\ \mathbf{G}\mathbf{x}\geq\mathbf{h}-\mathbf{E}\mathbf{y}-\mathbf{M}u\}.
\end{aligned}
\tag{1}
$$

Three players move in the order in which the operators appear, and each knows everything to its left:

| Symbol | Who | When it is chosen |
| :--- | :--- | :--- |
| $\mathbf{y}$ | the decision maker, **first stage** | before anything is known |
| $u$ | nature, choosing from the **uncertainty set** $\mathcal{U}$ | after seeing $\mathbf{y}$, as badly as possible |
| $\mathbf{x}$ | the decision maker again, **second stage** or **recourse** | after seeing both $\mathbf{y}$ and $u$ |

The first-stage cost is $\mathbf{c}^\top\mathbf{y}$ and the recourse cost is $\mathbf{b}^\top\mathbf{x}$. The sets $\mathbf{S_y}$ and $\mathbf{S_x}$ give the variable types: nonnegative, and possibly integer or binary. The set $\mathcal{F}(\mathbf{y},u)$ holds the responses that are allowed. Its constraint is easier to read as $\mathbf{E}\mathbf{y}+\mathbf{G}\mathbf{x}\geq\mathbf{h}-\mathbf{M}u$: what was prepared plus what is done now must cover a requirement that depends on the scenario. Neither $\mathbf{y}$ nor $u$ multiplies the recourse variables: both only shift the requirement that $\mathbf{x}$ has to meet. In this formulation $\mathbf{M}$ is a matrix of data, not a large constant.

### A small example

A shop orders $y$ units of an ingredient tonight at 4 per unit. Tomorrow's demand $u$ lies somewhere in $[80,120]$ and must be met. Tomorrow the shop can buy up to 10 units from a neighbor at 3 each, written $x_1$, and any amount from a retail store at 6 each, written $x_2$:

<span id="eq:example"></span>

$$
\min_{y\geq 0}\ 4y+\max_{u\in[80,120]}\ \min_{x_1,\,x_2\geq 0}\ \{\,3x_1+6x_2:\ x_1+x_2\geq u-y,\ \ x_1\leq 10\,\}.
\tag{2}
$$

Such a problem is read from the inside out.

1. **The response.** With $y$ and $u$ known, the shortfall is $s=\max(0,\,u-y)$. The shop fills it from the neighbor first and from the store after that, at a cost of $3\min(s,10)+6\max(0,\,s-10)$.
2. **Nature.** The cost rises with the shortfall, so the worst demand is $u=120$.
3. **The order.** While the worst-case shortfall exceeds 10, one more unit ordered at 4 replaces a store unit at 6. Once it is 10 or less, one more unit at 4 replaces a neighbor unit at 3. So the shop orders until the shortfall is exactly 10.

The answer is $y=110$: order 110 at a cost of 440, and in the worst case buy 10 from the neighbor for 30, a total of 470.

Two features of this example carry over to the general problem. The response is not one decision but one decision per scenario, and the worst scenario has to be found for each candidate $y$. Here it was the same for every $y$ because there is a single uncertain number. With many uncertain quantities the worst combination changes with $\mathbf{y}$.

## Why the problem is hard

Everything in Equation [(1)](#eq:two-stage) is linear, and the example was solved by inspection. Even so, Ben-Tal et al. (2004) show that two-stage robust linear problems can be NP-hard, and their Example 3.1 makes the difficulty concrete with a single first-stage variable. Here it is in the notation of these notes.

The first stage chooses one number $y$. The uncertain vector $u$ lies in the simplex $\Delta=\{u\geq 0:\ \sum_i u_i=1\}$, and the second stage chooses a vector $\mathbf{x}$. For a given $n\times n$ matrix $Q$, the problem is

<span id="eq:hard-example"></span>

$$
\min_{y}\ y\qquad\text{s.t. for every }u\in\Delta\text{ some }\mathbf{x}\text{ satisfies}\qquad
y-u^\top\mathbf{x}\geq 0,\qquad\mathbf{x}\geq Qu,\qquad-\mathbf{x}\geq-Qu.
\tag{3}
$$

- **The second stage has no choice.** The last two constraints say $\mathbf{x}\geq Qu$ and $\mathbf{x}\leq Qu$, so $\mathbf{x}=Qu$.
- **Substitute.** The first constraint becomes $y\geq u^\top Qu$.
- **Cover every scenario.** Since $y$ is chosen before $u$ is known, it must be at least $u^\top Qu$ for every $u$ in the simplex.

The smallest such $y$ is

<span id="eq:simplex-max"></span>

$$
y^*=\max_{u\in\Delta}\ u^\top Qu.
\tag{4}
$$

Solving this small two-stage problem is the same as maximizing a quadratic form over the simplex. The paper presents the example for responses restricted to affine functions of $u$. The forced response $\mathbf{x}=Qu$ is affine, so the restriction changes nothing here. Ben-Tal et al. point out that this is equivalent to checking whether a matrix is copositive, which is NP-hard (Murty and Kabadi, 1987).

A classical result gives a more tangible reason. Take a graph with $n$ nodes and let $Q$ be its adjacency matrix, so that $Q_{ij}=1$ when nodes $i$ and $j$ are joined and 0 otherwise. Motzkin and Straus (1965) proved that

<span id="eq:motzkin-straus"></span>

$$
\max_{u\in\Delta}\ u^\top Qu=1-\frac{1}{\omega},
\tag{5}
$$

where $\omega$ is the size of the largest **clique**, a group of nodes that are all joined to each other. For two nodes joined by one edge, $u^\top Qu=2u_1u_2$, which is largest at $u=(\tfrac12,\tfrac12)$, where it equals $\tfrac12=1-\tfrac12$; the largest clique has size 2. So a fast method for Equation [(3)](#eq:hard-example) would find the largest clique of any graph, and that is one of the classic NP-hard problems. One first-stage variable and linear constraints are already enough.

Two remarks connect the example to Equation [(1)](#eq:two-stage).

- In Equation [(3)](#eq:hard-example) the uncertain $u$ multiplies the recourse variable, which Equation [(1)](#eq:two-stage) does not allow. Ben-Tal et al. state that the problem can be NP-hard even with **fixed recourse**, where the uncertain data does not multiply the recourse variables, when the uncertainty set is a general polytope given by linear inequalities. Equation [(1)](#eq:two-stage) has fixed recourse, and Zeng and Zhao cite the result for it. No worked example is given for that case.
- In Equation [(1)](#eq:two-stage) the recourse cost is a convex function of $u$, so the worst case sits at a corner of $\mathcal{U}$. The trouble is the number of corners. A box in 30 dimensions has $2^{30}$ of them, about a billion.

Listing every corner is therefore not an option. The two methods below look for the few corners that matter.

## A shared loop

Write the worst-case recourse cost of a decision as a function:

<span id="eq:worst-case"></span>

$$
\mathcal{Q}(\mathbf{y})=\max_{u\in\mathcal{U}}\ \min_{\mathbf{x}}\ \{\,\mathbf{b}^\top\mathbf{x}:\ \mathbf{G}\mathbf{x}\geq\mathbf{h}-\mathbf{E}\mathbf{y}-\mathbf{M}u,\ \ \mathbf{x}\in\mathbf{S_x}\,\}.
\tag{6}
$$

The problem is then $\min_{\mathbf{y}}\ \mathbf{c}^\top\mathbf{y}+\mathcal{Q}(\mathbf{y})$. The function $\mathcal{Q}$ has no formula. It can only be evaluated at one $\mathbf{y}$ at a time, by solving Equation [(6)](#eq:worst-case). Both methods deal with this in the same way.

- The **master problem** replaces $\mathcal{Q}(\mathbf{y})$ by a variable $\eta$ and constrains $\eta$ with what has been learned so far. It knows only some of the constraints that the true problem has, so its optimal value is a **lower bound** on the true optimum.
- The **subproblem** evaluates $\mathcal{Q}$ at the master's candidate. The sum $\mathbf{c}^\top\mathbf{y}+\mathcal{Q}(\mathbf{y})$ is the true cost of a decision that could be implemented, so the smallest value seen so far is an **upper bound**.
- The loop stops when the two bounds meet, to within a tolerance.

The master is optimistic, the subproblem tells the truth about one candidate, and the methods differ only in what the subproblem's answer adds to the master.

## The Benders-dual method

The method needs two assumptions. The second stage is a linear program, so $\mathbf{x}$ is continuous. And the problem has **relatively complete recourse**: for every feasible $\mathbf{y}$ and every $u\in\mathcal{U}$, some feasible response exists.

### The subproblem in dual form

A maximum with a minimum inside it is not something a solver accepts. For fixed $\mathbf{y}$ and $u$, the inner minimum is a linear program, and it has the same value as its dual:

<span id="eq:dual"></span>

$$
\max_{\pi}\ \{\,(\mathbf{h}-\mathbf{E}\mathbf{y}-\mathbf{M}u)^\top\pi:\ \mathbf{G}^\top\pi\leq\mathbf{b},\ \ \pi\geq 0\,\}.
\tag{7}
$$

There is one dual variable per second-stage constraint. It is a price: the amount by which the recourse cost rises when the requirement of that constraint goes up by one unit. A feasible $\pi$ is a list of such prices, and its objective value, price times requirement, never exceeds the true recourse cost.

In the example the dual of the second stage is $\max\ (u-y)\,\pi-10\,\sigma$ subject to $\pi-\sigma\leq 3$, $\pi\leq 6$ and $\pi,\sigma\geq 0$, where $\pi$ prices one more unit of demand and $\sigma$ prices one more unit from the neighbor. Its feasible set has three corners:

| Price list $(\pi,\sigma)$ | Bound on the recourse cost | Exact when |
| :---: | :--- | :--- |
| $(0,0)$ | $0$ | there is no shortfall |
| $(3,0)$ | $3(u-y)$ | the shortfall is between 0 and 10 |
| $(6,3)$ | $6(u-y)-30$ | the shortfall is above 10 |

Replacing the inner minimum by its dual turns the two nested operators of Equation [(6)](#eq:worst-case) into a single maximization:

<span id="eq:sp1"></span>

$$
\mathbf{SP_1}:\qquad\mathcal{Q}(\mathbf{y})=\max_{u,\,\pi}\ \{\,(\mathbf{h}-\mathbf{E}\mathbf{y}-\mathbf{M}u)^\top\pi:\ \mathbf{G}^\top\pi\leq\mathbf{b},\ \ u\in\mathcal{U},\ \ \pi\geq 0\,\}.
\tag{8}
$$

Two properties of Equation [(8)](#eq:sp1) matter for what follows.

- **It is bilinear.** The objective contains the product of $u$ and $\pi$, so the problem is not convex. With $u$ frozen it is linear in $\pi$, and with $\pi$ frozen it is linear in $u$, so some optimal pair has $u$ at a corner of $\mathcal{U}$ and $\pi$ at a corner of the dual feasible set.
- **The dual feasible set contains no $\mathbf{y}$.** The constraints $\mathbf{G}^\top\pi\leq\mathbf{b}$, $\pi\geq 0$ involve only the recourse data. The first-stage decision changes how much is needed, not what things cost. A price list found for one $\mathbf{y}$ is therefore a valid price list for every other $\mathbf{y}$.

### The cut and the master problem

Suppose the current candidate is $\mathbf{y}^*_k$ and solving Equation [(8)](#eq:sp1) for it returns the scenario $u^*_k$ and the price list $\pi^*_k$. Freeze both and leave $\mathbf{y}$ free:

<span id="eq:benders-cut"></span>

$$
\eta\geq(\mathbf{h}-\mathbf{E}\mathbf{y}-\mathbf{M}u^*_k)^\top\pi^*_k.
\tag{9}
$$

This **optimality cut** is linear in $\mathbf{y}$. It is valid for every $\mathbf{y}$, because the pair $(u^*_k,\pi^*_k)$ is feasible in Equation [(8)](#eq:sp1) whatever $\mathbf{y}$ is, so the right side never exceeds $\mathcal{Q}(\mathbf{y})$. It is exact at $\mathbf{y}^*_k$, where that pair was the best one. The master problem collects the cuts found so far:

<span id="eq:mp1"></span>

$$
\mathbf{MP_1}:\qquad
\begin{aligned}
\min_{\mathbf{y},\,\eta}\ \ &\mathbf{c}^\top\mathbf{y}+\eta\\
\text{s.t.}\ \ &\mathbf{A}\mathbf{y}\geq\mathbf{d},\qquad\mathbf{y}\in\mathbf{S_y},\\
&\eta\geq(\mathbf{h}-\mathbf{E}\mathbf{y}-\mathbf{M}u^*_l)^\top\pi^*_l,\qquad l=1,\ldots,k.
\end{aligned}
\tag{10}
$$

### Benders-dual by hand

With no cuts the master would send $\eta$ to $-\infty$. Recourse costs are nonnegative here, so the run starts from $\eta\geq 0$. The paper does not discuss this starting bound.

| Round | Master solution | Lower bound | Subproblem at that $y$ | Upper bound | Cut added |
| :---: | :--- | :---: | :--- | :---: | :--- |
| 1 | $y=0$, $\eta=0$ | 0 | $u^*=120$, prices $(6,3)$, $\mathcal{Q}=690$ | 690 | $\eta\geq 6(120-y)-30$ |
| 2 | $y=115$, $\eta=0$ | 460 | $u^*=120$, prices $(3,0)$, $\mathcal{Q}=15$ | 475 | $\eta\geq 3(120-y)$ |
| 3 | $y=110$, $\eta=30$ | 470 | $u^*=120$, $\mathcal{Q}=30$ | 470 | stop |

Round 2 shows the weakness. The master has learned what demand 120 costs when the shortfall is large, and that line reaches zero at $y=115$. It concludes that ordering 115 leaves no recourse cost, while the truth is 15. The scenario was already known. What was missing was a second price list for the same scenario, and it took another round to get it.

In general each cut records one corner of $\mathcal{U}$ paired with one corner of the dual feasible set. That gives the first complexity result of the paper.

**Proposition 1.** Let $p$ be the number of corners of $\mathcal{U}$ and $q$ the number of corners of $\{\pi:\ \mathbf{G}^\top\pi\leq\mathbf{b},\ \pi\geq 0\}$. The Benders-dual method finds an optimal solution in $O(pq)$ rounds.

## Column-and-constraint generation

### Writing the scenarios out

Suppose first that the uncertainty set is a short list, $\mathcal{U}=\{u_1,\ldots,u_r\}$. The response is one decision per scenario, so give each scenario its own copy $\mathbf{x}^l$ of the recourse variables, meaning "what to do if $u_l$ happens". Equation [(1)](#eq:two-stage) becomes one ordinary optimization problem:

<span id="eq:enumeration"></span>

$$
\begin{aligned}
\min_{\mathbf{y},\,\eta,\,\mathbf{x}^1,\ldots,\mathbf{x}^r}\ \ &\mathbf{c}^\top\mathbf{y}+\eta\\
\text{s.t.}\ \ &\mathbf{A}\mathbf{y}\geq\mathbf{d},\qquad\mathbf{y}\in\mathbf{S_y},\\
&\eta\geq\mathbf{b}^\top\mathbf{x}^l,&&l=1,\ldots,r,\\
&\mathbf{E}\mathbf{y}+\mathbf{G}\mathbf{x}^l\geq\mathbf{h}-\mathbf{M}u_l,\qquad\mathbf{x}^l\in\mathbf{S_x},&&l=1,\ldots,r.
\end{aligned}
\tag{11}
$$

The maximum over scenarios has become a list of constraints on $\eta$: it must cover the response cost in every scenario, and because it is minimized it ends up equal to the largest. The inner minimum has merged with the outer one, since $\mathbf{y}$ and all the responses are now chosen together. There is one $\mathbf{y}$ for all scenarios, because it is chosen before the scenario is known. This is the structure of a two-stage stochastic program with the expected cost replaced by the largest cost.

When $\mathcal{U}$ is a polyhedron, the list would be its corners, and that list is too long. But Equation [(11)](#eq:enumeration) written for only some of the scenarios is still useful. Every constraint left out is one the true problem has, so the smaller problem is a relaxation and its value is a lower bound. In the example:

| Scenarios included | Solution | Value |
| :--- | :--- | :---: |
| only $u=80$ | $y=70$, 10 units from the neighbor | 310 |
| only $u=120$ | $y=110$, 10 units from the neighbor | 470 |
| both | $y=110$ | 470 |

Planning for demand 80 alone gives 310, which is too optimistic. Planning for demand 120 alone already gives the true optimum. A few **significant scenarios** usually determine the answer, and the task is to find them without listing the rest.

### Master problem, subproblem, and the loop

The C&CG master is Equation [(11)](#eq:enumeration) for the scenarios found so far:

<span id="eq:mp2"></span>

$$
\mathbf{MP_2}:\qquad
\begin{aligned}
\min_{\mathbf{y},\,\eta,\,\mathbf{x}^1,\ldots,\mathbf{x}^k}\ \ &\mathbf{c}^\top\mathbf{y}+\eta\\
\text{s.t.}\ \ &\mathbf{A}\mathbf{y}\geq\mathbf{d},\qquad\mathbf{y}\in\mathbf{S_y},\\
&\eta\geq\mathbf{b}^\top\mathbf{x}^l,&&l=1,\ldots,k,\\
&\mathbf{E}\mathbf{y}+\mathbf{G}\mathbf{x}^l\geq\mathbf{h}-\mathbf{M}u^*_l,\qquad\mathbf{x}^l\in\mathbf{S_x},&&l=1,\ldots,k.
\end{aligned}
\tag{12}
$$

The subproblem, called $\mathbf{SP_2}$ in the paper, is Equation [(6)](#eq:worst-case) itself, left in its primal form. It returns the worst scenario $u^*_{k+1}$ for the master's candidate, along with $\mathcal{Q}$ at that candidate. No price list is passed on. If the bounds have not met, the master receives a new block of variables $\mathbf{x}^{k+1}$ and the constraints

<span id="eq:block"></span>

$$
\eta\geq\mathbf{b}^\top\mathbf{x}^{k+1},\qquad\mathbf{E}\mathbf{y}+\mathbf{G}\mathbf{x}^{k+1}\geq\mathbf{h}-\mathbf{M}u^*_{k+1},\qquad\mathbf{x}^{k+1}\in\mathbf{S_x}.
\tag{13}
$$

New variables are columns and new constraints are rows, which gives the method its name. The new $\mathbf{x}^{k+1}$ is a variable, not the response the subproblem computed. That response was best only for the current $\mathbf{y}$. The master re-optimizes the response to scenario $u^*_{k+1}$ together with $\mathbf{y}$ in every later round, so the block describes what that scenario costs for every $\mathbf{y}$.

### C&CG by hand

The run starts from $\eta\geq 0$ again.

| Round | Master solution | Lower bound | Subproblem at that $y$ | Upper bound | Added to the master |
| :---: | :--- | :---: | :--- | :---: | :--- |
| 1 | $y=0$, $\eta=0$ | 0 | $u^*=120$, $\mathcal{Q}=690$ | 690 | $x^1_1,x^1_2\geq 0$ with $\eta\geq 3x^1_1+6x^1_2$, $\ y+x^1_1+x^1_2\geq 120$, $\ x^1_1\leq 10$ |
| 2 | $y=110$, $\eta=30$ | 470 | $u^*=120$, $\mathcal{Q}=30$ | 470 | stop |

After round 1 the master knows the whole cost of demand 120, and round 2 finds the optimum directly. The loop ends when the subproblem returns a scenario the master has already planned for.

### An infeasible second stage

Suppose the retail store did not exist, so that only the neighbor's 10 units were available. For any $y$ below 110, demand 120 cannot be met. The second stage is infeasible and $\mathcal{Q}(y)=+\infty$ by convention. The subproblem then returns a scenario with no feasible response, here $u^*=120$, and the same kind of block is added: $y+x^1\geq 120$ with $0\leq x^1\leq 10$. These constraints force $y\geq 110$ in the master. The block acts as a **feasibility cut**: it removes every first-stage decision that has no response to that scenario.

The paper's algorithm adds only the feasibility constraints in this case and leaves out the bound on $\eta$. It then remarks that the bound on $\eta$ is valid here too, because the scenario belongs to $\mathcal{U}$ and the true problem already requires $\eta$ to cover its cost. So optimality and feasibility can be handled by one rule: add the block of Equation [(13)](#eq:block) for every scenario the subproblem returns. Benders-dual has no general counterpart. When the second stage is infeasible its dual is unbounded, there is no optimal price list to build a cut from, and feasibility cuts have to be designed problem by problem.

**Proposition 2.** If the second stage is a linear program and relatively complete recourse holds, C&CG converges in $O(p)$ rounds, where $p$ is the number of corners of $\mathcal{U}$, or its size if it is a finite list.

The reason is short. If the subproblem returns a scenario that the master already contains, the master's $\eta$ already covers that scenario's cost at the current $\mathbf{y}$, and that cost is $\mathcal{Q}(\mathbf{y})$. The bounds are then equal. So every round that does not stop adds a new corner.

## Why one block is stronger than one cut

Fix a scenario $u^*$ and compare what each method tells the master about it. By linear programming duality, the exact cost of the best response to $u^*$ equals the best bound over all price lists:

<span id="eq:strength"></span>

$$
\begin{aligned}
\underbrace{\min_{\mathbf{x}\geq 0}\ \{\,\mathbf{b}^\top\mathbf{x}:\ \mathbf{G}\mathbf{x}\geq\mathbf{h}-\mathbf{E}\mathbf{y}-\mathbf{M}u^*\,\}}_{\text{what one C\&CG block enforces on }\eta}
\ &=\ \max_{\pi:\ \mathbf{G}^\top\pi\leq\mathbf{b},\ \pi\geq 0}(\mathbf{h}-\mathbf{E}\mathbf{y}-\mathbf{M}u^*)^\top\pi\\[4pt]
&\geq\ \underbrace{(\mathbf{h}-\mathbf{E}\mathbf{y}-\mathbf{M}u^*)^\top\pi^*}_{\text{what one Benders-dual cut enforces}}.
\end{aligned}
\tag{14}
$$

One block is equivalent to having every Benders-dual cut for that scenario at once. As a function of $\mathbf{y}$, the cost of a scenario is a convex piecewise-linear function. A block gives the master the whole function, and a cut gives it one linear piece.

<figure class="ccg-figure">
  <img src="/images/column-and-constraint-generation/cuts-vs-block.svg" alt="Two panels plotting the second-stage cost when demand is 120 against the order y, for y between 95 and 130. In both panels a thick bent line shows the true cost: it falls with slope 6 until y equals 110, where it is 30, then with slope 3 until y equals 120, where it reaches zero, and is flat after that. In the left panel one dashed straight line, the first Benders-dual cut, follows the steep part and continues below the bent line, crossing zero at y equals 115; a thin line shows what the master believes, the larger of that cut and zero, and a shaded triangle between y equals 110 and 120 marks where this is below the true cost, with a label at y equals 115 reading believed 0, truly 15. In the right panel a second dashed line follows the middle part, and the thin line now coincides with the bent line everywhere." width="1008" height="504" loading="lazy" />
  <figcaption>Figure 1. What the master knows about the cost of demand 120 in the example. The thick line is the true cost as a function of the order, which is what a single C&CG block enforces. Each dashed line is one Benders-dual cut. After one cut (left), the master underestimates the cost on the shaded region and proposes y = 115. After two cuts (right), its estimate matches the true cost.</figcaption>
</figure>

In the example the function has three pieces, one for each corner of the dual feasible set, and the starting bound $\eta\geq 0$ happened to supply one of them. With many second-stage constraints the number of pieces can be very large, and that number is what $q$ counts in Proposition 1.

**Proposition 3.** Under relatively complete recourse, with the same scenarios $u^*_1,\ldots,u^*_k$ in both master problems, the optimal value of $\mathbf{MP_1}$ is no larger than that of $\mathbf{MP_2}$.

Both values are lower bounds, so the larger one is the better one. The paper lists the remaining differences, which the table collects.

| | Benders-dual | C&CG |
| :--- | :--- | :--- |
| Returned by the subproblem | a scenario and a price list | a scenario |
| Added to the master | one constraint in $\mathbf{y}$ and $\eta$ | a copy of the recourse variables and their constraints |
| Size of the master | same variables, one more row per round | more rows and more columns per round |
| Infeasible second stage | feasibility cuts designed for each problem | the same block |
| Second stage | must be a linear program | the master accepts integer recourse variables as well |
| Rounds in the worst case | $O(pq)$ | $O(p)$ |
| Lower bound from the same scenarios | weaker or equal | stronger or equal |

On the fifth row: with integer recourse the subproblem becomes harder, and the authors treat that case in separate work with a nested version of the algorithm. Proposition 3 compares the two masters for the same scenarios. It does not say which method is faster overall, because a C&CG master is larger. The experiments answer that.

## What the Benders-dual cut needs

The cut of Equation [(9)](#eq:benders-cut) was valid for every $\mathbf{y}$ for one reason: a price list found at one decision remains feasible in the dual at every other decision. In Equation [(1)](#eq:two-stage) this holds by construction, because $\mathbf{y}$ appears only on the right-hand side of the recourse constraints, and a right-hand side enters the dual objective, not the dual constraints. The paper does not dwell on this, but it is worth stating as a test for whether the method applies:

- the second stage is a linear program, so that a dual exists;
- the first-stage decision enters neither the recourse matrix $\mathbf{G}$ nor the recourse cost $\mathbf{b}$.

To see the second condition fail, give the shop one more first-stage choice: a contract signed tonight that lowers the store price from 6 to 5. The dual constraint $\pi\leq 6$ becomes $\pi\leq 5$ under the contract, so the price list $(6,3)$ is no longer feasible. Its cut $\eta\geq 6(120-y)-30$ claims a recourse cost of at least 90 at $y=100$, while with the contract the true cost is $3\cdot 10+5\cdot 10=80$. The cut overstates the cost of decisions that include the contract and could remove the best one.

C&CG is not affected in the same way. Its block copies the primal constraints with the first-stage decision still a variable. The contract then appears as a product of a binary variable and $x_2$ in the cost, which has an exact linear replacement ([McCormick Envelopes and Big-M Constraints](/notes/mccormick-big-m/)).

## Solving the subproblem

Both methods assume an oracle for a max–min problem. The paper gives two ways to turn it into something a mixed-integer solver accepts. Both need the second stage to be a linear program.

**The dual form.** Equation [(8)](#eq:sp1) is a single maximization with products of $u$ and $\pi$. When the corners of $\mathcal{U}$ can be described with binary variables, each product is a binary times a continuous variable and has an exact linear replacement, given an upper bound on the dual variable. This route depends on the structure of the uncertainty set.

**The KKT form.** For a general polyhedral $\mathcal{U}$, the paper replaces the inner linear program by its optimality conditions. A response $\mathbf{x}$ is optimal for the second stage exactly when some $\pi$ satisfies

<span id="eq:kkt"></span>

$$
\begin{aligned}
&\mathbf{G}\mathbf{x}\geq\mathbf{h}-\mathbf{E}\mathbf{y}-\mathbf{M}u,\qquad\mathbf{x}\geq 0&&\text{(primal feasibility)}\\
&\mathbf{G}^\top\pi\leq\mathbf{b},\qquad\pi\geq 0&&\text{(dual feasibility)}\\
&(\mathbf{G}\mathbf{x}-\mathbf{h}+\mathbf{E}\mathbf{y}+\mathbf{M}u)_i\,\pi_i=0\ \ \forall i,\qquad(\mathbf{b}-\mathbf{G}^\top\pi)_j\,x_j=0\ \ \forall j&&\text{(complementary slackness)}
\end{aligned}
\tag{15}
$$

The subproblem becomes: maximize $\mathbf{b}^\top\mathbf{x}$ over $u\in\mathcal{U}$, $\mathbf{x}$ and $\pi$ subject to Equation [(15)](#eq:kkt). The inner minimum is gone, and $u$ enters linearly. The cost is the last line. Each complementary slackness condition says that one of two nonnegative quantities is zero: a constraint with a positive price must hold with equality, and an activity that costs more than it delivers stays at zero. Such an either-or condition takes a binary variable $v_j$ and a large constant $B$:

<span id="eq:big-m"></span>

$$
x_j\leq B\,v_j,\qquad(\mathbf{b}-\mathbf{G}^\top\pi)_j\leq B\,(1-v_j),\qquad v_j\in\{0,1\}.
\tag{16}
$$

The paper writes $M$ for this constant. These notes use $B$, because $\mathbf{M}$ is already the matrix in Equation [(1)](#eq:two-stage).

| | Dual form | KKT form |
| :--- | :--- | :--- |
| Products of variables | $u$ times $\pi$, in the objective | a price times a slack, in the constraints |
| Uncertainty set | corners must have a binary description | any polyhedron |
| Binary variables | those that describe $\mathcal{U}$ | one for each second-stage constraint and variable |
| Constants needed | upper bounds on the dual variables | upper bounds on the dual variables, the slacks and $\mathbf{x}$ |

In both forms the constants must be valid, and the paper notes that bounds derived from the problem perform better than arbitrary large numbers.

## What the experiments show

The paper tests both methods on a robust location–transportation problem. The first stage decides which facilities to open and how much capacity to install. Demand is then revealed, and the second stage ships goods to customers. Each customer's demand can rise above a base level, and a budget parameter limits the total deviation, in the manner of Bertsimas and Sim (2004). Both methods use the same subproblem solver, so the comparison isolates what is sent back to the master. The instances have 30 sites and 30 customers, or 70 of each. The numbers are in Tables 1 to 3 of the paper. The messages are these.

- **C&CG is faster by an order of magnitude or more,** and its advantage grows with the size of the problem.
- **The gain comes from the number of rounds.** C&CG needs about 5 on average at both sizes. Benders-dual needs about 50 at the smaller size and about 140 at the larger.
- **The number of C&CG rounds does not grow with the size of the problem.** The authors read this as evidence that few significant scenarios determine the worst case, however large the instance.
- **The larger master is not a handicap in these tests.** The time per master solve is about the same for both methods. The authors suggest that scenario blocks keep the structure of the original model while Benders-dual cuts are dense inequalities that hide it. They offer this as a likely reason and do not test it.

The study covers one class of problems with continuous recourse and one family of uncertainty sets. The C&CG master does grow every round, which is harmless when five rounds suffice and could become the bottleneck on a problem that needs hundreds of scenarios.

## Summary

A two-stage robust problem is a min–max–min: decide, face the worst case, respond. It is NP-hard even in small linear forms, and the worst case sits at one of a very large number of corners of the uncertainty set. Both exact methods alternate between a master problem, which gives a lower bound and a candidate decision, and a subproblem, which finds the worst scenario for that candidate and gives an upper bound. Benders-dual sends back one linear cut, built from one scenario and one list of dual prices, and may need the same scenario many times. It also needs the first-stage decision to stay out of the recourse matrix and the recourse cost. C&CG sends back the scenario with its own recourse variables and constraints. That block is as strong as all the Benders-dual cuts for the scenario together, it handles an infeasible second stage in the same form, and it brings the worst-case number of rounds from $O(pq)$ down to $O(p)$. In the paper's experiments a handful of scenarios is enough, so C&CG finishes in about five rounds.

## References

1. Bo Zeng and Long Zhao. “Solving Two-Stage Robust Optimization Problems Using a Column-and-Constraint Generation Method.” *Operations Research Letters*, 41(5):457–461, 2013.
2. Aharon Ben-Tal, Alexander Goryashko, Elana Guslitzer, and Arkadi Nemirovski. “Adjustable Robust Solutions of Uncertain Linear Programs.” *Mathematical Programming*, 99(2):351–376, 2004.
3. Theodore S. Motzkin and Ernst G. Straus. “Maxima for Graphs and a New Proof of a Theorem of Turán.” *Canadian Journal of Mathematics*, 17:533–540, 1965.
4. Katta G. Murty and Santosh N. Kabadi. “Some NP-Complete Problems in Quadratic and Nonlinear Programming.” *Mathematical Programming*, 39(2):117–129, 1987.
5. Dimitris Bertsimas and Melvyn Sim. “The Price of Robustness.” *Operations Research*, 52(1):35–53, 2004.
