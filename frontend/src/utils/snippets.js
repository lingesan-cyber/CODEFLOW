export const DEFAULT_SNIPPETS = {
  python: `# Welcome to CodeFlow!
# This program introduces: variables, loops, conditionals, and functions

def greet(name):
    # Create a greeting message
    message = "Hello, " + name
    return message

# Call the function and store the result
result = greet("Alice")
print(result)

# Count from 1 to 5 using a loop
for i in range(1, 6):
    if i % 2 == 0:
        print(str(i) + " is even")
    else:
        print(str(i) + " is odd")
`,

  java: `// Welcome to CodeFlow!
// This program introduces: variables, loops, conditionals, and methods

public class Main {
    // A method that creates a greeting
    static String greet(String name) {
        String message = "Hello, " + name;
        return message;
    }

    public static void main(String[] args) {
        // Call the method and print
        String result = greet("Alice");
        System.out.println(result);

        // Count from 1 to 5 using a loop
        for (int i = 1; i <= 5; i++) {
            if (i % 2 == 0) {
                System.out.println(i + " is even");
            } else {
                System.out.println(i + " is odd");
            }
        }
    }
}
`,

  c: `// Welcome to CodeFlow!
// This program introduces: variables, loops, conditionals, and functions

#include <stdio.h>

// A function that creates a greeting
void greet(char name[]) {
    printf("Hello, %s\\n", name);
}

int main() {
    // Call the function
    greet("Alice");

    // Count from 1 to 5 using a loop
    for (int i = 1; i <= 5; i++) {
        if (i % 2 == 0) {
            printf("%d is even\\n", i);
        } else {
            printf("%d is odd\\n", i);
        }
    }
    return 0;
}
`,

  cpp: `// Welcome to CodeFlow!
// This program introduces: variables, loops, conditionals, and functions

#include <iostream>
using namespace std;

// A function that creates a greeting
string greet(string name) {
    string message = "Hello, " + name;
    return message;
}

int main() {
    // Call the function and print
    string result = greet("Alice");
    cout << result << endl;

    // Count from 1 to 5 using a loop
    for (int i = 1; i <= 5; i++) {
        if (i % 2 == 0) {
            cout << i << " is even" << endl;
        } else {
            cout << i << " is odd" << endl;
        }
    }
    return 0;
}
`,

  javascript: `// Welcome to CodeFlow!
// This program introduces: variables, loops, conditionals, and functions

// A function that creates a greeting
function greet(name) {
    let message = "Hello, " + name;
    return message;
}

// Call the function and store the result
let result = greet("Alice");
console.log(result);

// Count from 1 to 5 using a loop
for (let i = 1; i <= 5; i++) {
    if (i % 2 === 0) {
        console.log(i + " is even");
    } else {
        console.log(i + " is odd");
    }
}
`,
};
