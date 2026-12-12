# JavaScript Study Notes

## Introduction

### What is JavaScript?

English
JavaScript is a high-level, dynamically typed language. It runs in browsers and on servers through runtimes such as Node.js. It executes on a single main thread and handles async work through the event loop.

Marathi
JavaScript ही एक high-level आणि dynamically typed भाषा आहे. ती browser मध्ये आणि Node.js वापरून server वर चालते. ती एका main thread वर चालते आणि async कामे event loop द्वारे हाताळते.

> Note: ECMAScript is the language standard. JavaScript is its most widely used implementation.

#### How code runs

Source Code → Parsing → Compilation → Execution

## Variables and Data Types

### var, let and const

| Feature | `var` | `let` | `const` |
| --- | --- | --- | --- |
| Scope | Function | Block | Block |
| Redeclare in same scope | Yes | No | No |
| Reassign | Yes | Yes | No |
| Access before declaration | `undefined` | `ReferenceError` | `ReferenceError` |

```javascript
let score = 10;
score = 20;

const user = { name: "Asha" };
user.name = "Ravi";
console.log(score, user.name); // 20 Ravi
```

> Note: `const` prevents reassignment of the variable. It does not make an object or array immutable.

### Data Types

- Primitive: `string`, `number`, `bigint`, `boolean`, `undefined`, `null`, `symbol`
- Non-primitive: `object` (includes arrays and functions)

```javascript
console.log(typeof "hi");      // string
console.log(typeof 42);        // number
console.log(typeof null);      // object
console.log(typeof []);        // object
console.log(Array.isArray([])); // true
```

> Note: `typeof null` returns `"object"`. This is a long-standing bug kept for backward compatibility.

### Type Coercion

English
JavaScript can convert one type to another automatically. `==` allows coercion, while `===` compares both type and value.

Marathi
JavaScript काही वेळा एक type आपोआप दुसऱ्या type मध्ये बदलते. `==` मध्ये हे रूपांतर होते, पण `===` type आणि value दोन्ही तपासते.

```javascript
console.log(5 == "5");   // true
console.log(5 === "5");  // false
console.log("5" + 1);    // 51
console.log("5" - 1);    // 4
```

#### Falsy values

- `false`
- `0`, `-0`, `0n`
- `""`
- `null`
- `undefined`
- `NaN`

## Operators

### Logical and Nullish Operators

| Operator | Returns the right side when |
| --- | --- |
| `&&` | Left side is truthy |
| `\|\|` | Left side is falsy |
| `??` | Left side is `null` or `undefined` |

```javascript
const count = 0;
console.log(count || 10); // 10
console.log(count ?? 10); // 0

const profile = {};
console.log(profile.address?.city); // undefined
```

## Control Flow

### Conditions

```javascript
const marks = 72;

if (marks >= 75) {
  console.log("Distinction");
} else if (marks >= 40) {
  console.log("Pass");
} else {
  console.log("Fail");
}
```

### Loops

| Loop | Use Case |
| --- | --- |
| `for` | Known number of iterations |
| `while` | Repeat while a condition is true |
| `do...while` | Run at least once |
| `for...of` | Values of an iterable |
| `for...in` | Enumerable keys of an object |

```javascript
for (const fruit of ["mango", "banana"]) {
  console.log(fruit);
}

for (const key in { a: 1, b: 2 }) {
  console.log(key);
}
```

## Functions

### Function Types

```javascript
function add(a, b) {
  return a + b;
}

const subtract = function (a, b) {
  return a - b;
};

const multiply = (a, b) => a * b;

console.log(add(2, 3), subtract(5, 1), multiply(4, 2)); // 5 4 8
```

### Default and Rest Parameters

```javascript
function total(label = "Sum", ...nums) {
  const result = nums.reduce((acc, n) => acc + n, 0);
  return `${label}: ${result}`;
}

console.log(total(undefined, 1, 2, 3)); // Sum: 6
```

### Higher-Order Functions

English
A higher-order function takes a function as an argument, returns a function, or does both.

Marathi
जे function दुसरे function argument म्हणून घेते किंवा function return करते, त्याला higher-order function म्हणतात.

```javascript
const repeat = (times, action) => {
  for (let i = 0; i < times; i++) action(i);
};

repeat(3, console.log);
```

## Scope, Hoisting and Closures

### Scope

- Global scope
- Module scope
- Function scope
- Block scope

Current Scope → Outer Scope → Global Scope → `ReferenceError`

### Hoisting

English
Declarations are processed before code runs. Function declarations can be called early. `var` starts as `undefined`, while `let` and `const` stay in the Temporal Dead Zone until their declaration runs.

Marathi
Code चालण्याआधी declarations वर प्रक्रिया होते. Function declaration आधीच call करता येते. `var` ची सुरुवातीची value `undefined` असते, तर `let` आणि `const` declaration येईपर्यंत Temporal Dead Zone मध्ये राहतात.

```javascript
greet();           // Hello
console.log(city); // undefined

function greet() {
  console.log("Hello");
}

var city = "Pune";
```

### Closures

English
A closure is a function together with access to variables from the scope where it was created, even after the outer function has returned.

Marathi
बाहेरील function संपल्यानंतरही आतील function ला त्याचे variables वापरता येतात. यालाच closure म्हणतात.

```javascript
function createCounter() {
  let count = 0;
  return () => ++count;
}

const next = createCounter();
console.log(next()); // 1
console.log(next()); // 2
```

> Note: Interview tip: closures are used for data privacy, function factories, `debounce` and `throttle`.

## The this Keyword

### Binding Rules

| Call Style | Value of `this` |
| --- | --- |
| `obj.method()` | `obj` |
| `new Fn()` | The newly created object |
| `fn.call(x)` or `fn.apply(x)` | `x` (in strict mode) |
| Plain `fn()` | `undefined` in strict mode, global object otherwise |
| Arrow function | Inherited from the surrounding scope |

### call, apply and bind

```javascript
function intro(city, country) {
  return `${this.name}, ${city}, ${country}`;
}

const person = { name: "Meera" };

console.log(intro.call(person, "Pune", "India"));
console.log(intro.apply(person, ["Pune", "India"]));

const bound = intro.bind(person, "Pune");
console.log(bound("India"));
```

## Arrays

### Common Methods

| Method | Use Case | Changes original |
| --- | --- | --- |
| `map` | Transform each item | No |
| `filter` | Keep matching items | No |
| `reduce` | Combine into one value | No |
| `find` | First matching item | No |
| `slice` | Copy a portion | No |
| `splice` | Add or remove items | Yes |
| `push`, `pop` | Change the end | Yes |
| `sort` | Order items | Yes |
| `toSorted` | Sorted copy | No |

```javascript
const nums = [1, 2, 3, 4];

console.log(nums.map((n) => n * 2));             // [2, 4, 6, 8]
console.log(nums.filter((n) => n % 2 === 0));    // [2, 4]
console.log(nums.reduce((sum, n) => sum + n, 0)); // 10
console.log([10, 2, 1].sort((a, b) => a - b));   // [1, 2, 10]
```

> Note: Without a compare function, `sort` compares items as strings.

## Objects and Modern Syntax

### Destructuring, Spread and Rest

```javascript
const student = { name: "Sam", age: 21, city: "Nashik" };

const { name, ...details } = student;
const updated = { ...student, age: 22 };
const [first, , third] = [10, 20, 30];

console.log(name, details, updated.age, first, third);
```

### Shallow and Deep Copy

```javascript
const original = { info: { level: 1 } };

const shallow = { ...original };
const deep = structuredClone(original);

original.info.level = 2;
console.log(shallow.info.level); // 2
console.log(deep.info.level);    // 1
```

> Note: `structuredClone` cannot copy functions.

## Prototypes and Classes

### Prototype Chain

English
Objects can inherit properties from another object called a prototype. If a property is missing on an object, JavaScript searches up the chain.

Marathi
एक object दुसऱ्या object कडून properties मिळवू शकतो. त्या दुसऱ्या object ला prototype म्हणतात. Property सापडली नाही तर JavaScript ती prototype chain मध्ये शोधते.

Object → Prototype → `Object.prototype` → `null`

### Classes

```javascript
class Animal {
  #energy = 100;

  constructor(name) {
    this.name = name;
  }

  speak() {
    return `${this.name} makes a sound`;
  }

  get energy() {
    return this.#energy;
  }
}

class Dog extends Animal {
  speak() {
    return `${this.name} barks`;
  }
}

const dog = new Dog("Tommy");
console.log(dog.speak(), dog.energy); // Tommy barks 100
```

## Asynchronous JavaScript

### Callbacks

```javascript
setTimeout(() => {
  console.log("Runs later");
}, 1000);
```

### Promises

| State | Meaning |
| --- | --- |
| Pending | Still in progress |
| Fulfilled | Completed successfully |
| Rejected | Failed |

```javascript
const wait = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

wait(500)
  .then(() => console.log("Done"))
  .catch((error) => console.error(error))
  .finally(() => console.log("Finished"));
```

### async and await

```javascript
async function getUser(id) {
  try {
    const response = await fetch(`https://jsonplaceholder.typicode.com/users/${id}`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error(error.message);
    return null;
  }
}

getUser(1).then((user) => console.log(user?.name));
```

> Note: `fetch` does not reject on HTTP errors such as 404 or 500. Check `response.ok`.

#### Promise combinators

| Method | Settles when |
| --- | --- |
| `Promise.all` | All fulfil, or one rejects |
| `Promise.allSettled` | All have settled |
| `Promise.race` | The first one settles |
| `Promise.any` | The first one fulfils, or all reject |

### Event Loop

English
Synchronous code runs first. When the call stack is empty, all queued microtasks run before the next task.

Marathi
आधी synchronous code चालतो. Call stack रिकामा झाल्यावर पुढील task घेण्याआधी सर्व microtasks पूर्ण होतात.

Call Stack → Microtask Queue → Task Queue

```javascript
console.log("A");
setTimeout(() => console.log("B"), 0);
Promise.resolve().then(() => console.log("C"));
console.log("D");
```

The output order is A → D → C → B

> Note: Promise callbacks are microtasks. `setTimeout` callbacks are tasks.

## Error Handling

### try, catch and finally

```javascript
class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}

try {
  throw new ValidationError("Age is required");
} catch (error) {
  console.log(`${error.name}: ${error.message}`);
} finally {
  console.log("Check complete");
}
```

## Modules

### Export and Import

File `math.js`:

```javascript
export const add = (a, b) => a + b;

export default function square(n) {
  return n * n;
}
```

File `app.js`:

```javascript
import square, { add } from "./math.js";

console.log(add(2, 3), square(4));
```

## DOM and Events

### Selecting and Updating Elements

```javascript
const button = document.querySelector("#save");
const list = document.querySelector("#items");

button.addEventListener("click", () => {
  const item = document.createElement("li");
  item.textContent = "New item";
  list.appendChild(item);
});
```

> Note: Prefer `textContent` over `innerHTML` for user input to reduce XSS risk.

### Event Delegation

English
Attach one listener to a parent and use bubbling to handle events from its children.

Marathi
प्रत्येक child वर listener लावण्याऐवजी parent वर एकच listener लावा. Event bubbling मुळे child चा event parent पर्यंत पोहोचतो.

Capturing → Target → Bubbling

```javascript
document.querySelector("#items").addEventListener("click", (event) => {
  const item = event.target.closest("li");
  if (item) item.classList.toggle("done");
});
```

## Browser Storage

| Feature | Lifetime | Sent to server automatically |
| --- | --- | --- |
| `localStorage` | Until cleared | No |
| `sessionStorage` | Until the tab closes | No |
| Cookies | Session or set expiry | Yes, with matching requests |

```javascript
localStorage.setItem("theme", JSON.stringify({ dark: true }));
const theme = JSON.parse(localStorage.getItem("theme"));
console.log(theme.dark);
```

## Interview Essentials

### Debounce and Throttle

| Technique | Behaviour | Use Case |
| --- | --- | --- |
| Debounce | Runs after calls stop for a set time | Search box |
| Throttle | Runs at most once per interval | Scroll handler |

```javascript
function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

function throttle(fn, interval) {
  let last = 0;
  return function (...args) {
    const now = Date.now();
    if (now - last >= interval) {
      last = now;
      fn.apply(this, args);
    }
  };
}
```

### Quick Questions

1. What is the difference between `==` and `===`?
2. What is a closure, and where would you use it?
3. Why does a `Promise` callback run before a `setTimeout` callback?
4. How does `this` differ in arrow functions?
5. What is the difference between a shallow copy and a deep copy?

### Revision Path

Variables → Functions → Scope → Closures → Objects → Async → DOM → Practice
