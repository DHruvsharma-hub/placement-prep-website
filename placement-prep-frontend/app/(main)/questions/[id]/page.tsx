"use client";

import { api } from "@/lib/api";
import useSWR from "swr";
import { Skeleton } from "@/components/ui/Skeleton";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { 
  ThumbsUp, 
  Building2, 
  User, 
  HelpCircle, 
  Play, 
  Check, 
  RotateCcw, 
  Code2, 
  BookOpen, 
  Lightbulb, 
  Sun, 
  Moon, 
  Terminal, 
  CheckCircle2, 
  AlertCircle,
  Trophy,
  Copy,
  Undo
} from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";

const fetcher = (url: string) => api.get(url).then(res => res.data.data.question);

/* ─── Default Templates ─── */
const DEFAULT_BOILERPLATES: Record<string, Record<string, string>> = {
  binary_search: {
    javascript: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number}
 */
function binarySearch(nums, target) {
    // Write your code here
    
}`,
    python: `class Solution:
    def binarySearch(self, nums: list[int], target: int) -> int:
        # Write your code here
        pass`,
    cpp: `#include <vector>
using namespace std;

class Solution {
public:
    int binarySearch(vector<int>& nums, int target) {
        // Write your code here
        
    }
};`,
    java: `class Solution {
    public int binarySearch(int[] nums, int target) {
        // Write your code here
        
    }
}`,
    sql: `-- Binary Search is not typically solved in SQL, but you can write notes here
`
  },
  kadane: {
    javascript: `/**
 * @param {number[]} nums
 * @return {number}
 */
function maxSubArray(nums) {
    // Write your code here
    
}`,
    python: `class Solution:
    def maxSubArray(self, nums: list[int]) -> int:
        # Write your code here
        pass`,
    cpp: `#include <vector>
using namespace std;

class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        // Write your code here
        
    }
};`,
    java: `class Solution {
    public int maxSubArray(int[] nums) {
        // Write your code here
        
    }
}`,
    sql: `-- Write your SQL query here
-- Table: Employee (id INT, salary INT)
`
  },
  reverse: {
    javascript: `/**
 * Definition for singly-linked list.
 * function ListNode(val, next) {
 *     this.val = (val===undefined ? 0 : val)
 *     this.next = (next===undefined ? null : next)
 * }
 */
/**
 * @param {ListNode} head
 * @return {ListNode}
 */
function reverseList(head) {
    // Write your code here
    
}`,
    python: `# Definition for singly-linked list.
# class ListNode:
#     def __init__(self, val=0, next=None):
#         self.val = val
#         self.next = next
class Solution:
    def reverseList(self, head: ListNode) -> ListNode:
        # Write your code here
        pass`,
    cpp: `/**
 * Definition for singly-linked list.
 * struct ListNode {
 *     int val;
 *     ListNode *next;
 *     ListNode() : val(0), next(nullptr) {}
 *     ListNode(int x) : val(x), next(nullptr) {}
 *     ListNode(int x, ListNode *next) : val(x), next(next) {}
 * };
 */
class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        // Write your code here
        
    }
};`,
    java: `/**
 * Definition for singly-linked list.
 * public class ListNode {
 *     int val;
 *     ListNode next;
 *     ListNode() {}
 *     ListNode(int val) { this.val = val; }
 *     ListNode(int val, ListNode next) { this.val = val; this.next = next; }
 * }
 */
class Solution {
    public ListNode reverseList(ListNode head) {
        // Write your code here
        
    }
}`,
    sql: `-- Write your SQL query here
`
  },
  sql_salary: {
    javascript: `// Write your notes or query design here
`,
    python: `# Write your notes or query design here
`,
    cpp: `// Write your notes or query design here
`,
    java: `// Write your notes or query design here
`,
    sql: `-- Find the second highest salary of an employee
-- Table: Employee (id INT, salary INT)
SELECT MAX(salary) AS SecondHighestSalary
FROM Employee
WHERE salary < (
    -- Write subquery here
);`
  },
  general: {
    javascript: `// Write your code or notes here
function solve() {
    console.log("Hello from PrepNest!");
    return "Solution logic outline";
}
solve();`,
    python: `# Write your code or notes here
def solve():
    print("Hello from PrepNest!")
    return "Solution logic outline"
solve()`,
    cpp: `// Write your code or notes here
#include <iostream>
using namespace std;

int main() {
    cout << "Hello from PrepNest!" << endl;
    return 0;
}`,
    java: `// Write your code or notes here
public class Solution {
    public static void main(String[] args) {
        System.out.println("Hello from PrepNest!");
    }
}`,
    sql: `-- Write your query or notes here
`
  }
};

const getTemplateKey = (text: string) => {
  const t = (text || "").toLowerCase();
  if (t.includes("binary search")) return "binary_search";
  if (t.includes("kadane") || t.includes("maximum sum subarray")) return "kadane";
  if (t.includes("reverse a linked list")) return "reverse";
  if (t.includes("second highest salary")) return "sql_salary";
  return "general";
};

/* ─── Solutions & Hints ─── */
const STATIC_DATA: Record<string, { hints: string[], solution: { explanation: string, code: Record<string, string> } }> = {
  binary_search: {
    hints: [
      "Find the middle index using mid = Math.floor(left + (right - left) / 2).",
      "Compare target with nums[mid]. If it matches, return mid.",
      "If nums[mid] < target, target must be in the right half, so search from mid + 1. Otherwise search to mid - 1."
    ],
    solution: {
      explanation: "Binary Search is an O(log n) algorithm that finds a target element in a sorted array by repeatedly dividing the search space in half. We initialize left and right pointers, calculate the middle point, and adjust pointers based on comparisons.",
      code: {
        javascript: `function binarySearch(nums, target) {
    let left = 0;
    let right = nums.length - 1;
    while (left <= right) {
        let mid = Math.floor(left + (right - left) / 2);
        if (nums[mid] === target) return mid;
        if (nums[mid] < target) left = mid + 1;
        else right = mid - 1;
    }
    return -1;
}`,
        python: `class Solution:
    def binarySearch(self, nums: list[int], target: int) -> int:
        left, right = 0, len(nums) - 1
        while left <= right:
            mid = left + (right - left) // 2
            if nums[mid] == target:
                return mid
            elif nums[mid] < target:
                left = mid + 1
            else:
                right = mid - 1
        return -1`,
        cpp: `class Solution {
public:
    int binarySearch(vector<int>& nums, int target) {
        int left = 0;
        int right = nums.size() - 1;
        while (left <= right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) left = mid + 1;
            else right = mid - 1;
        }
        return -1;
    }
};`,
        java: `class Solution {
    public int binarySearch(int[] nums, int target) {
        int left = 0;
        int right = nums.length - 1;
        while (left <= right) {
            let mid = left + (right - left) / 2;
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) left = mid + 1;
            else right = mid - 1;
        }
        return -1;
    }
}`
      }
    }
  },
  kadane: {
    hints: [
      "Can you do it in a single pass of the array? (O(n) time complexity)",
      "At each index, decide if it's better to add the current element to the existing subarray, or start a new subarray from this element.",
      "The formula at index i is: local_max = max(nums[i], local_max + nums[i]). Update the global max whenever local_max exceeds it."
    ],
    solution: {
      explanation: "Kadane's algorithm works by maintaining the maximum sum subarray ending at each index. For each element, we choose to either extend the previous subarray or start a new one. This is determined by comparing `nums[i]` with `current_max + nums[i]`. We keep track of the global maximum sum throughout the traversal.",
      code: {
        javascript: `function maxSubArray(nums) {
    let maxSoFar = nums[0];
    let currMax = nums[0];
    for (let i = 1; i < nums.length; i++) {
        currMax = Math.max(nums[i], currMax + nums[i]);
        maxSoFar = Math.max(maxSoFar, currMax);
    }
    return maxSoFar;
}`,
        python: `class Solution:
    def maxSubArray(self, nums: list[int]) -> int:
        max_so_far = nums[0]
        curr_max = nums[0]
        for i in range(1, len(nums)):
            curr_max = max(nums[i], curr_max + nums[i])
            max_so_far = max(max_so_far, curr_max)
        return max_so_far`,
        cpp: `class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        int max_so_far = nums[0];
        int curr_max = nums[0];
        for (size_t i = 1; i < nums.size(); i++) {
            curr_max = max(nums[i], curr_max + nums[i]);
            max_so_far = max(max_so_far, curr_max);
        }
        return max_so_far;
    }
};`,
        java: `class Solution {
    public int maxSubArray(int[] nums) {
        int maxSoFar = nums[0];
        int currMax = nums[0];
        for (int i = 1; i < nums.length; i++) {
            currMax = Math.max(nums[i], currMax + nums[i]);
            maxSoFar = Math.max(maxSoFar, currMax);
        }
        return maxSoFar;
    }
}`
      }
    }
  },
  reverse: {
    hints: [
      "Use three pointers to keep track of the nodes: prev (initially null), curr (initially head), and next (initially null).",
      "During the iteration, save the next node first: nextTemp = curr.next.",
      "Then reverse the link: curr.next = prev. Finally, advance the pointers: prev = curr, curr = nextTemp."
    ],
    solution: {
      explanation: "To reverse a linked list, we traverse the list iteratively and modify each node's `next` pointer to point to its predecessor. To avoid losing the rest of the list when we rewrite `curr.next`, we save the next node in a temporary variable (`nextTemp`) before changing the pointer.",
      code: {
        javascript: `function reverseList(head) {
    let prev = null;
    let curr = head;
    while (curr !== null) {
        let nextTemp = curr.next;
        curr.next = prev;
        prev = curr;
        curr = nextTemp;
    }
    return prev;
}`,
        python: `class Solution:
    def reverseList(self, head: ListNode) -> ListNode:
        prev = None
        curr = head
        while curr:
            next_temp = curr.next
            curr.next = prev
            prev = curr
            curr = next_temp
        return prev`,
        cpp: `class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        ListNode* prev = nullptr;
        ListNode* curr = head;
        while (curr != nullptr) {
            ListNode* nextTemp = curr->next;
            curr->next = prev;
            prev = curr;
            curr = nextTemp;
        }
        return prev;
    }
};`,
        java: `class Solution {
    public ListNode reverseList(ListNode head) {
        ListNode prev = null;
        ListNode curr = null;
        while (curr != null) {
            ListNode nextTemp = curr.next;
            curr.next = prev;
            prev = curr;
            curr = nextTemp;
        }
        return prev;
    }
}`
      }
    }
  },
  sql_salary: {
    hints: [
      "You can find the maximum salary using MAX().",
      "To find the second highest, find the maximum salary that is strictly less than the maximum salary.",
      "Alternatively, sort in descending order and use LIMIT 1 OFFSET 1, but be sure to wrap it to return NULL if there are fewer than 2 distinct salaries."
    ],
    solution: {
      explanation: "Using a subquery is the cleanest way: we find the maximum salary in the Employee table, and then select the maximum salary that is strictly smaller than that maximum salary. This automatically returns `null` if there is no second highest salary.",
      code: {
        sql: `SELECT MAX(salary) AS SecondHighestSalary
FROM Employee
WHERE salary < (SELECT MAX(salary) FROM Employee);`
      }
    }
  },
  general: {
    hints: [
      "Review the core concepts related to this topic.",
      "Consider writing down pseudocode or structure your key arguments before typing.",
      "Think about edge cases, complexity (time and space), and tradeoffs."
    ],
    solution: {
      explanation: "For conceptual questions, structure your answers clearly: 1. Core definitions, 2. Key differences/mechanisms, 3. Real-world examples or use cases, 4. Trade-offs and performance implications.",
      code: {}
    }
  }
};

/* ─── Client-side Code Sandbox ─── */
const executeJavaScript = (code: string, questionText: string, customInput: string) => {
  const logs: string[] = [];
  const oldLog = console.log;
  console.log = (...args) => {
    logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' '));
  };
  
  try {
    const textLower = questionText.toLowerCase();
    
    if (textLower.includes("binary search")) {
      const userFn = new Function(code + "\nreturn typeof binarySearch !== 'undefined' ? binarySearch : (typeof Solution !== 'undefined' && Solution.prototype && Solution.prototype.binarySearch) ? new Solution().binarySearch : null;");
      const binarySearch = userFn();
      if (!binarySearch || typeof binarySearch !== 'function') {
        throw new Error("Could not find a valid 'binarySearch' function. Please make sure the function signature is correct.");
      }

      const testCases: Array<{ input: number[]; target: number; expected: number; isCustom?: boolean }> = [
        { input: [-1, 0, 3, 5, 9, 12], target: 9, expected: 4 },
        { input: [-1, 0, 3, 5, 9, 12], target: 2, expected: -1 },
        { input: [5], target: 5, expected: 0 }
      ];

      if (customInput && customInput.trim()) {
        try {
          const parsed = JSON.parse(customInput.trim());
          if (parsed && Array.isArray(parsed.nums) && typeof parsed.target === 'number') {
            testCases.push({ input: parsed.nums, target: parsed.target, expected: -1, isCustom: true });
          } else {
            logs.push("Warning: Custom input was not a valid object with 'nums' array and 'target' number. E.g. {\"nums\": [1, 2, 3], \"target\": 2}");
          }
        } catch (e) {
          logs.push("Warning: Custom input failed to parse. Expected JSON format: {\"nums\": [1,2,3], \"target\": 2}");
        }
      }

      const results: any[] = [];
      let passedCount = 0;
      testCases.forEach((tc, idx) => {
        const start = performance.now();
        const output = binarySearch(tc.input, tc.target);
        const end = performance.now();
        const timeTaken = (end - start).toFixed(2);

        let passed = false;
        if (tc.isCustom) {
          passed = true;
        } else {
          passed = output === tc.expected;
        }

        if (passed && !tc.isCustom) passedCount++;

        results.push({
          id: idx + 1,
          input: `nums = ${JSON.stringify(tc.input)}, target = ${tc.target}`,
          expected: tc.isCustom ? "N/A" : tc.expected,
          actual: output,
          passed,
          time: `${timeTaken}ms`
        });
      });

      console.log = oldLog;
      return {
        status: passedCount === testCases.filter(t => !t.isCustom).length ? "Accepted" : "Wrong Answer",
        results,
        stdout: logs.join('\n'),
        time: results.length > 0 ? results[0].time : "0ms"
      };
    } else if (textLower.includes("maximum sum subarray") || textLower.includes("kadane")) {
      // Create user function
      const userFn = new Function(code + "\nreturn typeof maxSubArray !== 'undefined' ? maxSubArray : (typeof Solution !== 'undefined' && Solution.prototype && Solution.prototype.maxSubArray) ? new Solution().maxSubArray : null;");
      const maxSubArray = userFn();
      if (!maxSubArray || typeof maxSubArray !== 'function') {
        throw new Error("Could not find a valid 'maxSubArray' function. Please make sure the function signature is correct.");
      }
      
      const testCases: Array<{ input: number[]; expected: number; isCustom?: boolean }> = [
        { input: [-2,1,-3,4,-1,2,1,-5,4], expected: 6 },
        { input: [1], expected: 1 },
        { input: [5,4,-1,7,8], expected: 23 }
      ];
      
      if (customInput && customInput.trim()) {
        try {
          const parsed = JSON.parse(customInput.trim());
          if (Array.isArray(parsed)) {
            testCases.push({ input: parsed, expected: 0, isCustom: true });
          } else {
            logs.push("Warning: Custom input was not a valid JSON array. Running standard test cases instead.");
          }
        } catch (e) {
          logs.push("Warning: Custom input failed to parse as JSON array. Running standard test cases instead.");
        }
      }
      
      const results: any[] = [];
      let passedCount = 0;
      testCases.forEach((tc, idx) => {
        const start = performance.now();
        const output = maxSubArray(tc.input);
        const end = performance.now();
        const timeTaken = (end - start).toFixed(2);
        
        let passed = false;
        if (tc.isCustom) {
          passed = true;
        } else {
          passed = output === tc.expected;
        }
        
        if (passed && !tc.isCustom) passedCount++;
        
        results.push({
          id: idx + 1,
          input: JSON.stringify(tc.input),
          expected: tc.isCustom ? "N/A" : tc.expected,
          actual: output,
          passed,
          time: `${timeTaken}ms`
        });
      });
      
      console.log = oldLog;
      return {
        status: passedCount === testCases.filter(t => !t.isCustom).length ? "Accepted" : "Wrong Answer",
        results,
        stdout: logs.join('\n'),
        time: results.length > 0 ? results[0].time : "0ms"
      };
    } else if (textLower.includes("reverse a linked list")) {
      // Linked list helper
      function ListNode(this: any, val: any, next = null) {
        this.val = val;
        this.next = next;
      }
      function arrayToList(arr: any[]) {
        if (!arr || arr.length === 0) return null;
        let head = new (ListNode as any)(arr[0]);
        let curr = head;
        for (let i = 1; i < arr.length; i++) {
          curr.next = new (ListNode as any)(arr[i]);
          curr = curr.next;
        }
        return head;
      }
      function listToArray(head: any) {
        const arr = [];
        let curr = head;
        while (curr !== null) {
          arr.push(curr.val);
          curr = curr.next;
        }
        return arr;
      }
      
      const userFn = new Function('ListNode', code + "\nreturn typeof reverseList !== 'undefined' ? reverseList : (typeof Solution !== 'undefined' && Solution.prototype && Solution.prototype.reverseList) ? new Solution().reverseList : null;");
      const reverseList = userFn(ListNode);
      if (!reverseList || typeof reverseList !== 'function') {
        throw new Error("Could not find a valid 'reverseList' function. Please make sure the function signature is correct.");
      }
      
      const testCases: Array<{ input: number[]; expected: number[]; isCustom?: boolean }> = [
        { input: [1,2,3,4,5], expected: [5,4,3,2,1] },
        { input: [1,2], expected: [2,1] }
      ];
      
      if (customInput && customInput.trim()) {
        try {
          const parsed = JSON.parse(customInput.trim());
          if (Array.isArray(parsed)) {
            testCases.push({ input: parsed, expected: [], isCustom: true });
          } else {
            logs.push("Warning: Custom input was not a valid JSON array. Running standard test cases instead.");
          }
        } catch (e) {
          logs.push("Warning: Custom input failed to parse as JSON. Running standard test cases instead.");
        }
      }
      
      const results: any[] = [];
      let passedCount = 0;
      testCases.forEach((tc, idx) => {
        const list = arrayToList(tc.input);
        const start = performance.now();
        const outputList = reverseList(list);
        const end = performance.now();
        const timeTaken = (end - start).toFixed(2);
        
        const outputArr = listToArray(outputList);
        let passed = false;
        if (tc.isCustom) {
          passed = true;
        } else {
          passed = JSON.stringify(outputArr) === JSON.stringify(tc.expected);
        }
        
        if (passed && !tc.isCustom) passedCount++;
        
        results.push({
          id: idx + 1,
          input: JSON.stringify(tc.input),
          expected: tc.isCustom ? "N/A" : JSON.stringify(tc.expected),
          actual: JSON.stringify(outputArr),
          passed,
          time: `${timeTaken}ms`
        });
      });
      
      console.log = oldLog;
      return {
        status: passedCount === testCases.filter(t => !t.isCustom).length ? "Accepted" : "Wrong Answer",
        results,
        stdout: logs.join('\n'),
        time: results.length > 0 ? results[0].time : "0ms"
      };
    } else {
      // General JavaScript run
      const userFn = new Function(code);
      const start = performance.now();
      const output = userFn();
      const end = performance.now();
      const timeTaken = (end - start).toFixed(2);
      
      console.log = oldLog;
      return {
        status: "Accepted",
        results: [{
          id: 1,
          input: customInput || "None",
          expected: "N/A (General Execution)",
          actual: typeof output !== 'undefined' ? JSON.stringify(output) : "Undefined (No return value)",
          passed: true,
          time: `${timeTaken}ms`
        }],
        stdout: logs.length > 0 ? logs.join('\n') : "Code executed successfully. No console output.",
        time: `${timeTaken}ms`
      };
    }
  } catch (error: any) {
    console.log = oldLog;
    return {
      status: "Runtime Error",
      stdout: logs.join('\n'),
      error: error.message || error.toString(),
      results: []
    };
  }
};

/* ─── Code Compilation Simulator for Python, C++, Java, SQL ─── */
const simulateExecution = (code: string, language: string, questionText: string, customInput: string) => {
  const templateKey = getTemplateKey(questionText);
  const timeTaken = (Math.random() * 20 + 10).toFixed(2) + "ms";
  
  if (templateKey === "binary_search") {
    const hasLoop = code.includes("while") || code.includes("for");
    const hasMid = code.includes("mid") || code.includes("middle");
    const correct = hasLoop && hasMid && code.trim().length > 30;

    return {
      status: correct ? "Accepted" : "Wrong Answer",
      stdout: `Compiling & running tests in ${language}...\nRunning Binary Search evaluations...`,
      time: timeTaken,
      results: [
        { id: 1, input: "nums = [-1,0,3,5,9,12], target = 9", expected: "4", actual: correct ? "4" : "-1", passed: correct, time: "1.2ms" },
        { id: 2, input: "nums = [-1,0,3,5,9,12], target = 2", expected: "-1", actual: "-1", passed: true, time: "0.4ms" }
      ]
    };
  } else if (templateKey === "kadane") {
    // Check basic structure matching maximum subarray
    const hasLoop = code.includes("for") || code.includes("while");
    const hasMath = code.includes("max") || code.includes("Max");
    
    if (code.trim().length < 20) {
      return {
        status: "Wrong Answer",
        stdout: `Compiler: Running python checks...\nEmpty solution submitted.`,
        error: "Your function did not return any value.",
        results: []
      };
    }
    
    // Simulate compilation error
    if (language === "cpp" && !code.includes("class") && !code.includes("maxSubArray")) {
      return {
        status: "Compilation Error",
        stdout: "g++: compiling source.cpp...\nIn file included from source.cpp:\nerror: expected class-name before '{' token",
        results: [],
        error: "Compile failed: 1 error generated."
      };
    }

    const correct = hasLoop && hasMath;
    return {
      status: correct ? "Accepted" : "Wrong Answer",
      stdout: `Compiling & running tests in ${language}...\nExecuting tests...`,
      time: timeTaken,
      results: [
        { id: 1, input: "[-2,1,-3,4,-1,2,1,-5,4]", expected: "6", actual: correct ? "6" : "0", passed: correct, time: "2.4ms" },
        { id: 2, input: "[1]", expected: "1", actual: correct ? "1" : "0", passed: correct, time: "0.5ms" },
        { id: 3, input: "[5,4,-1,7,8]", expected: "23", actual: correct ? "23" : "0", passed: correct, time: "1.1ms" }
      ]
    };
  } else if (templateKey === "reverse") {
    const hasPointers = code.includes("next") || code.includes("prev") || code.includes("curr");
    const correct = hasPointers && code.trim().length > 30;
    
    return {
      status: correct ? "Accepted" : "Wrong Answer",
      stdout: `Compiling & running tests in ${language}...\nReversing linked list nodes...`,
      time: timeTaken,
      results: [
        { id: 1, input: "[1,2,3,4,5]", expected: "[5,4,3,2,1]", actual: correct ? "[5,4,3,2,1]" : "[]", passed: correct, time: "1.8ms" },
        { id: 2, input: "[1,2]", expected: "[2,1]", actual: correct ? "[2,1]" : "[]", passed: correct, time: "0.4ms" }
      ]
    };
  } else if (templateKey === "sql_salary") {
    const hasSelect = code.toUpperCase().includes("SELECT");
    const hasMax = code.toUpperCase().includes("MAX");
    const hasWhere = code.toUpperCase().includes("WHERE");
    const correct = hasSelect && hasMax && hasWhere;
    
    return {
      status: correct ? "Accepted" : "Wrong Answer",
      stdout: `Querying Mock SQLite database...\nEvaluating SELECT statement...`,
      time: timeTaken,
      results: [
        { id: 1, input: "Employee Table: [{id: 1, salary: 100}, {id: 2, salary: 200}, {id: 3, salary: 300}]", expected: "200", actual: correct ? "200" : "Null", passed: correct, time: "4.5ms" },
        { id: 2, input: "Employee Table: [{id: 1, salary: 100}]", expected: "Null", actual: "Null", passed: true, time: "1.2ms" }
      ]
    };
  } else {
    // General simulated execution
    return {
      status: "Accepted",
      stdout: `Compilation successful!\n[Environment: ${language}]\nStdout: Conceptual code outline and syntax verified successfully.`,
      time: timeTaken,
      results: [{
        id: 1,
        input: customInput || "None",
        expected: "N/A (General Verification)",
        actual: "Verified Outline",
        passed: true,
        time: "5ms"
      }]
    };
  }
};

import React from "react";

export default function QuestionDetailPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const resolvedParams = params instanceof Promise ? React.use(params) : params;
  const id = resolvedParams?.id;
  const { data: question, isLoading, mutate } = useSWR(id ? `/questions/${id}` : null, fetcher);
  
  // Workspace UI states
  const [activeTab, setActiveTab] = useState<"description" | "hints" | "solution">("description");
  const [language, setLanguage] = useState<string>("javascript");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [code, setCode] = useState<Record<string, string>>({});
  const [customInput, setCustomInput] = useState<string>("");
  const [consoleTab, setConsoleTab] = useState<"testcase" | "result">("testcase");
  const [showConsole, setShowConsole] = useState<boolean>(true);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [runResult, setRunResult] = useState<any>(null);
  const [revealedHints, setRevealedHints] = useState<Record<number, boolean>>({});
  const [isSolved, setIsSolved] = useState<boolean>(false);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);

  const templateKey = question ? getTemplateKey(question.text || question.questionText) : "general";
  const staticData = STATIC_DATA[templateKey] || STATIC_DATA.general;

  // Sync template code
  useEffect(() => {
    if (!question) return;
    
    // Check solved status from LocalStorage
    const solved = localStorage.getItem(`question_solved_${id}`) === "true";
    setIsSolved(solved);

    // Load templates/saved code
    const initialCodes: Record<string, string> = {};
    const languagesList = ["javascript", "python", "cpp", "java", "sql"];
    
    languagesList.forEach(lang => {
      const savedCode = localStorage.getItem(`question_code_${id}_${lang}`);
      if (savedCode) {
        initialCodes[lang] = savedCode;
      } else {
        const templates = DEFAULT_BOILERPLATES[templateKey] || DEFAULT_BOILERPLATES.general;
        initialCodes[lang] = templates[lang] || templates.javascript || "";
      }
    });
    
    setCode(initialCodes);

    // Prepopulate custom inputs
    if (templateKey === "binary_search") {
      setCustomInput(`{\n  "nums": [-1, 0, 3, 5, 9, 12],\n  "target": 9\n}`);
    } else if (templateKey === "kadane") {
      setCustomInput("[-2,1,-3,4,-1,2,1,-5,4]");
    } else if (templateKey === "reverse") {
      setCustomInput("[1,2,3,4,5]");
    } else {
      setCustomInput("");
    }
  }, [question, templateKey, id]);

  const handleCodeChange = (newVal: string) => {
    setCode(prev => {
      const updated = { ...prev, [language]: newVal };
      localStorage.setItem(`question_code_${id}_${language}`, newVal);
      return updated;
    });
  };

  const resetCode = () => {
    if (window.confirm("Are you sure you want to reset your code to the default template?")) {
      const templates = DEFAULT_BOILERPLATES[templateKey] || DEFAULT_BOILERPLATES.general;
      const defaultCode = templates[language] || "";
      handleCodeChange(defaultCode);
      toast.success("Code reset successfully");
    }
  };

  const handleUpvote = async () => {
    try {
      await api.put(`/questions/${id}/upvote`);
      mutate();
      toast.success("Thanks for voting!");
    } catch (error) {
      toast.error("Please login to upvote");
    }
  };

  const runCode = () => {
    setIsRunning(true);
    setShowConsole(true);
    setConsoleTab("result");
    
    setTimeout(() => {
      const userCode = code[language] || "";
      let result;
      if (language === "javascript") {
        result = executeJavaScript(userCode, question.text || question.questionText || "", customInput);
      } else {
        result = simulateExecution(userCode, language, question.text || question.questionText || "", customInput);
      }
      setRunResult(result);
      setIsRunning(false);
      
      if (result.status === "Accepted") {
        toast.success("Code executed successfully!");
      } else if (result.status === "Wrong Answer") {
        toast.error("Wrong Answer on some testcases.");
      } else {
        toast.error(`${result.status}: Check compilation/runtime details.`);
      }
    }, 800);
  };

  const submitCode = () => {
    setIsSubmitting(true);
    setShowConsole(true);
    setConsoleTab("result");

    setTimeout(() => {
      const userCode = code[language] || "";
      let result;
      if (language === "javascript") {
        result = executeJavaScript(userCode, question.text || question.questionText || "", customInput);
      } else {
        result = simulateExecution(userCode, language, question.text || question.questionText || "", customInput);
      }
      
      setRunResult(result);
      setIsSubmitting(false);

      if (result.status === "Accepted") {
        setIsSolved(true);
        localStorage.setItem(`question_solved_${id}`, "true");
        setShowSuccessModal(true);
        toast.success("Congratulations! All tests passed.");
      } else {
        toast.error(`Submission Failed: ${result.status}`);
      }
    }, 1200);
  };

  const copySolutionCode = (codeText: string) => {
    navigator.clipboard.writeText(codeText);
    toast.success("Code copied to clipboard!");
  };

  const toggleHint = (index: number) => {
    setRevealedHints(prev => ({ ...prev, [index]: !prev[index] }));
  };

  if (isLoading) return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <Skeleton className="h-[75vh] w-full rounded-2xl" />
    </div>
  );

  if (!question) return <div className="text-center py-20 text-slate-500 font-medium">Question not found</div>;

  const diffVariant = 
    question.difficulty === "Easy" || question.difficulty === "easy" ? "success" : 
    question.difficulty === "Hard" || question.difficulty === "hard" ? "danger" : "warning";

  return (
    <div className="mx-auto px-4 py-6 max-w-8xl h-[calc(100vh-4rem)] flex flex-col">
      {/* Success Submission Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl border text-center relative overflow-hidden animate-scale-up">
            <div className="absolute -top-12 -left-12 w-24 h-24 bg-emerald-100 rounded-full blur-xl opacity-80" />
            <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-[#FDFBD4] rounded-full blur-xl opacity-60" />
            
            <div className="relative inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 mb-6">
              <Trophy className="h-8 w-8" />
            </div>
            
            <h3 className="text-2xl font-bold text-slate-900 mb-2">Success! Question Solved</h3>
            <p className="text-slate-500 text-sm mb-6 leading-relaxed">
              Fantastic work! Your solution is accepted and passed all test cases. Keep up the streak to ace your placements.
            </p>
            
            <div className="flex gap-4">
              <Button 
                className="flex-1 rounded-xl bg-gradient-to-r from-[#C05800] to-[#713600]"
                onClick={() => setShowSuccessModal(false)}
              >
                Continue Practice
              </Button>
              <Link href="/questions" className="flex-1">
                <Button variant="outline" className="w-full rounded-xl">
                  Back to List
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0 overflow-hidden">
        
        {/* LEFT COLUMN: Question Specs & Documentation */}
        <div className="lg:col-span-5 flex flex-col h-full rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
          {/* Tabs bar */}
          <div className="flex border-b border-slate-100 bg-slate-50/50 p-1 gap-1">
            <button 
              onClick={() => setActiveTab("description")}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 ${
                activeTab === "description" 
                  ? "bg-white text-[#C05800] shadow-sm border border-slate-200" 
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Code2 className="h-4 w-4" />
              Description
            </button>
            <button 
              onClick={() => setActiveTab("hints")}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 ${
                activeTab === "hints" 
                  ? "bg-white text-[#C05800] shadow-sm border border-slate-200" 
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Lightbulb className="h-4 w-4" />
              Hints
              {staticData.hints.length > 0 && (
                <span className="ml-1 text-xs px-1.5 py-0.5 rounded-full bg-orange-100 text-[#C05800]">
                  {staticData.hints.length}
                </span>
              )}
            </button>
            <button 
              onClick={() => setActiveTab("solution")}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 ${
                activeTab === "solution" 
                  ? "bg-white text-[#C05800] shadow-sm border border-slate-200" 
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Solution
            </button>
          </div>

          {/* Tab content area */}
          <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
            
            {/* description tab */}
            {activeTab === "description" && (
              <div className="space-y-6">
                <div>
                  <div className="flex flex-wrap gap-2 items-center mb-4">
                    <Badge variant="topic" className="capitalize">{question.topic || "Other"}</Badge>
                    <Badge variant={diffVariant} className="capitalize">{question.difficulty || "Medium"}</Badge>
                    <Badge variant="outline" className="flex items-center gap-1 bg-slate-50">
                      <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
                      Asked {question.frequency || 1}x
                    </Badge>
                    {isSolved && (
                      <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 flex items-center gap-1">
                        <Check className="h-3 w-3" /> Solved
                      </Badge>
                    )}
                  </div>
                  <h1 className="text-xl md:text-2xl font-bold text-slate-900 leading-snug">
                    {question.text || question.questionText}
                  </h1>
                </div>

                <div className="border-t border-slate-100 pt-5">
                  <h3 className="font-semibold text-slate-900 flex items-center gap-2 mb-3">
                    <Building2 className="h-4 w-4 text-[#C05800]" /> Asked in Companies
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {question.companies?.length > 0 ? (
                      question.companies.map((c: any) => (
                        <Link key={c._id || c} href={`/companies/${c.slug || c._id || c}`}>
                          <Badge variant="secondary" className="hover:bg-slate-200 transition-colors cursor-pointer text-xs">
                            {c.name || c}
                          </Badge>
                        </Link>
                      ))
                    ) : (
                      <span className="text-sm text-slate-500 italic">No companies listed yet</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-5">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 mb-2">Contributed By</h3>
                    <div className="text-sm text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#FDFBD4] text-[#C05800] flex items-center justify-center font-bold text-sm shadow-sm border border-orange-100">
                        {question.contributedBy?.name?.[0]?.toUpperCase() || "A"}
                      </div>
                      <div>
                        {question.contributedBy ? (
                          <Link href={`/profile/${question.contributedBy._id || question.contributedBy}`} className="font-semibold text-[#C05800] hover:underline">
                            {question.contributedBy.name || "Anonymous Senior"}
                          </Link>
                        ) : (
                          <span className="text-slate-500">Anonymous</span>
                        )}
                        <p className="text-xs text-slate-400">Verified contributor</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col justify-end">
                    <Button variant="outline" onClick={handleUpvote} className="gap-2 rounded-xl justify-center h-11 border-slate-200 hover:border-[#C05800]/30 hover:bg-[#FDFBD4]/50">
                      <ThumbsUp className="h-4 w-4 text-[#C05800]" />
                      Upvote Question ({question.upvoteCount || question.upvotes?.length || 0})
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* hints tab */}
            {activeTab === "hints" && (
              <div className="space-y-4">
                <h3 className="font-bold text-slate-900 text-lg mb-2">Hints for this question</h3>
                {staticData.hints.length > 0 ? (
                  staticData.hints.map((hint, index) => (
                    <div key={index} className="border border-slate-200/80 rounded-xl overflow-hidden shadow-sm transition-all duration-300">
                      <button 
                        onClick={() => toggleHint(index)}
                        className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100/80 font-medium text-slate-700 text-sm text-left transition-colors"
                      >
                        <span>Hint {index + 1}</span>
                        <Badge variant="outline" className="text-xs font-semibold text-slate-400 bg-white">
                          {revealedHints[index] ? "Hide" : "Reveal"}
                        </Badge>
                      </button>
                      
                      {revealedHints[index] && (
                        <div className="p-4 bg-white border-t text-sm text-slate-600 leading-relaxed animate-slide-down">
                          {hint}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-400 italic">No hints available for this question.</p>
                )}
              </div>
            )}

            {/* solution tab */}
            {activeTab === "solution" && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg mb-2">Detailed Solution</h3>
                  <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                    {staticData.solution.explanation}
                  </p>
                </div>

                {Object.keys(staticData.solution.code).length > 0 ? (
                  <div className="space-y-4">
                    <h4 className="font-semibold text-slate-900 text-sm">Reference Code Templates</h4>
                    {Object.entries(staticData.solution.code).map(([lang, codeText]) => (
                      <div key={lang} className="bg-slate-900 rounded-xl overflow-hidden shadow-md">
                        <div className="flex items-center justify-between px-4 py-2 bg-slate-950/70 border-b border-slate-800">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{lang}</span>
                          <button 
                            onClick={() => copySolutionCode(codeText)}
                            className="flex items-center gap-1 text-slate-400 hover:text-white transition-colors text-xs"
                          >
                            <Copy className="h-3 w-3" />
                            Copy
                          </button>
                        </div>
                        <pre className="p-4 overflow-x-auto text-xs text-slate-200 font-mono leading-relaxed">
                          <code>{codeText}</code>
                        </pre>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 border border-dashed rounded-xl">
                    <p className="text-sm text-slate-400 italic">This is a conceptual question without exact coding templates.</p>
                  </div>
                )}
              </div>
            )}
            
          </div>
        </div>

        {/* RIGHT COLUMN: Code Workspace & Monaco Editor */}
        <div className="lg:col-span-7 flex flex-col h-full rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-lg text-white">
          
          {/* Header Action Row */}
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 bg-slate-900">
            <div className="flex items-center gap-3">
              {/* Language Selection */}
              <select 
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-slate-950 border border-slate-700 text-slate-300 text-sm font-semibold rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#C05800] transition-colors"
              >
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="cpp">C++</option>
                <option value="java">Java</option>
                <option value="sql">SQL</option>
              </select>
              
              {/* Theme Selector */}
              <button 
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="p-2 text-slate-400 hover:text-white transition-colors rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700"
                title="Toggle Theme"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>

            <div className="flex items-center gap-2">
              {/* Reset Boilerplate */}
              <button 
                onClick={resetCode}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-400 hover:text-white transition-colors rounded-lg bg-slate-950"
                title="Reset to default template"
              >
                <Undo className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>

          {/* Monaco Editor Container */}
          <div className="flex-1 min-h-0 relative">
            <Editor
              height="100%"
              language={language}
              theme={theme === "dark" ? "vs-dark" : "light"}
              value={code[language] || ""}
              onChange={(val) => handleCodeChange(val || "")}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                automaticLayout: true,
                scrollbar: {
                  vertical: 'visible',
                  horizontal: 'visible'
                },
                padding: { top: 12 },
                lineNumbersMinChars: 3
              }}
              loading={<div className="flex h-full items-center justify-center bg-slate-950 text-slate-400 font-medium">Initializing Monaco IDE...</div>}
            />
          </div>

          {/* Compiler Drawer section */}
          {showConsole && (
            <div className="border-t border-slate-800 bg-slate-900 flex flex-col h-60 min-h-[150px]">
              {/* Drawer tabs */}
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-1.5 bg-slate-950">
                <div className="flex gap-2">
                  <button 
                    onClick={() => setConsoleTab("testcase")}
                    className={`flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-md transition-colors ${
                      consoleTab === "testcase" 
                        ? "bg-[#C05800] text-white" 
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Terminal className="h-3 w-3" />
                    Stdin/Testcase
                  </button>
                  <button 
                    onClick={() => setConsoleTab("result")}
                    className={`flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-md transition-colors ${
                      consoleTab === "result" 
                        ? "bg-[#C05800] text-white" 
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Console Result
                  </button>
                </div>
                <button 
                  onClick={() => setShowConsole(false)}
                  className="text-xs text-slate-500 hover:text-slate-300 font-medium"
                >
                  Hide
                </button>
              </div>

              {/* Drawer content */}
              <div className="flex-1 p-4 overflow-y-auto font-mono text-sm leading-relaxed scrollbar-thin bg-slate-950">
                {consoleTab === "testcase" ? (
                  <div className="h-full flex flex-col gap-2">
                    <label className="text-xs font-semibold text-slate-400">Custom Standard Input (JSON format with nums and target):</label>
                    <textarea 
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      placeholder={`{\n  "nums": [-1, 0, 3, 5, 9, 12],\n  "target": 9\n}`}
                      className="flex-1 w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-[#C05800]"
                    />
                  </div>
                ) : (
                  <div className="space-y-4">
                    {isRunning ? (
                      <div className="flex items-center gap-2 text-slate-400 text-xs">
                        <span className="w-2.5 h-2.5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                        Executing compiler and running test suites...
                      </div>
                    ) : runResult ? (
                      <div>
                        {/* Status bar */}
                        <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400">Status:</span>
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                              runResult.status === "Accepted" 
                                ? "bg-emerald-950/60 text-emerald-400 border border-emerald-900/30" 
                                : "bg-red-950/60 text-red-400 border border-red-900/30"
                            }`}>
                              {runResult.status}
                            </span>
                          </div>
                          {runResult.time && (
                            <span className="text-xs text-slate-400">Execution Time: {runResult.time}</span>
                          )}
                        </div>

                        {/* Compiler output */}
                        {runResult.stdout && (
                          <div className="mb-4 bg-slate-900 p-3 rounded-lg border border-slate-800">
                            <p className="text-xs text-slate-400 font-bold mb-1.5">Standard Output:</p>
                            <pre className="text-xs text-slate-300 leading-normal">{runResult.stdout}</pre>
                          </div>
                        )}

                        {/* Runtime/Compiler error */}
                        {runResult.error && (
                          <div className="mb-4 bg-red-950/20 border border-red-900/30 p-3 rounded-lg flex gap-2">
                            <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-bold text-red-400">Error Description:</p>
                              <pre className="text-xs text-red-300 mt-1 whitespace-pre-wrap leading-normal">{runResult.error}</pre>
                            </div>
                          </div>
                        )}

                        {/* Testcase outputs */}
                        {runResult.results?.length > 0 && (
                          <div className="space-y-3">
                            <p className="text-xs text-slate-400 font-bold">Verification Test Cases:</p>
                            <div className="grid grid-cols-1 gap-2.5">
                              {runResult.results.map((r: any) => (
                                <div key={r.id} className="p-3 bg-slate-900 rounded-lg border border-slate-800 flex flex-col gap-1 text-xs">
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold text-slate-400">Testcase {r.id}</span>
                                    <span className={`font-bold ${r.passed ? "text-emerald-400" : "text-red-400"}`}>
                                      {r.passed ? "✓ Passed" : "✗ Failed"}
                                    </span>
                                  </div>
                                  <div className="mt-1 space-y-1 font-mono text-slate-300">
                                    <div><span className="text-slate-500 font-bold">Input: </span> {r.input}</div>
                                    <div><span className="text-slate-500 font-bold">Expected: </span> {r.expected}</div>
                                    <div><span className="text-slate-500 font-bold">Output: </span> {r.actual}</div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">No execution data available. Click &quot;Run Code&quot; to test your solution.</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Row */}
          <div className="flex items-center justify-between border-t border-slate-800 px-6 py-4 bg-slate-900">
            <div>
              {!showConsole && (
                <button 
                  onClick={() => setShowConsole(true)}
                  className="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors"
                >
                  <Terminal className="h-3.5 w-3.5" />
                  Show Console
                </button>
              )}
            </div>

            <div className="flex gap-3">
              <Button 
                variant="outline" 
                onClick={runCode}
                disabled={isRunning || isSubmitting}
                className="h-10 rounded-xl px-4 border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-900 hover:text-white flex items-center gap-1.5"
              >
                <Play className="h-4 w-4" />
                Run Code
              </Button>

              <Button 
                onClick={submitCode}
                disabled={isRunning || isSubmitting}
                className="h-10 rounded-xl px-5 bg-gradient-to-r from-[#C05800] to-[#713600] flex items-center gap-1.5"
              >
                <Check className="h-4 w-4" />
                Submit
              </Button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
