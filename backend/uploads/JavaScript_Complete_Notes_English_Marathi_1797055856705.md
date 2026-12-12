# JavaScript Complete Notes

## 📘 CHAPTER 1 : JavaScript Fundamentals

### 📌 Part 1 : Getting Started

#### Introduction to JavaScript

**Definition / What is it?:**

English
JavaScript (JS) is a programming language that makes web pages interactive. It runs in browsers and, with Node.js, on servers.

Marathi
JavaScript (JS) ही web page ला interactive बनवणारी programming language आहे. ती browser मध्ये आणि Node.js च्या मदतीने server वरही चालते.

**Key Features / Why Use It:**

- **Interpreted:** run code directly, no separate compile step
- **Dynamic typing:** a variable can hold any type
- **Event-driven:** reacts to clicks, typing and timers
- **Full stack:** works on both front end and back end

**Syntax:**

```html
<script src="app.js" defer></script> <!-- external file -->
<script>
  // inline JavaScript code
</script>
```

**Example & Output:**

```javascript
// This is a single-line comment
/* This is a multi-line comment */
console.log("Hello, JavaScript!");
console.log(5 + 3);
```

```text
Output:
Hello, JavaScript!
8
```

> ⚠️ **Note:** JavaScript and Java are different languages. Use `defer` so the script runs after the HTML is parsed.

#### Variables: var, let, const

**Definition / What is it?:**

English
A variable is a named container for a value. Use `const` by default and `let` when the value must change.

Marathi
Variable म्हणजे value साठवण्यासाठी नाव दिलेला डबा. साधारणपणे `const` वापरा आणि value बदलणार असेल तेव्हा `let` वापरा.

**Key Features / Why Use It:**

- **let:** block scoped, can be reassigned
- **const:** block scoped, cannot be reassigned
- **var:** function scoped, old style

| Feature | var | let | const |
| --- | --- | --- | --- |
| Scope | Function | Block | Block |
| Reassign | Yes | Yes | No |
| Redeclare | Yes | No | No |
| Use before declaration | `undefined` | Error | Error |

**Syntax:**

```javascript
// let name = value;
// const NAME = value;
```

**Example & Output:**

```javascript
let score = 10;
score = 15;
const user = { name: "Asha" };
user.name = "Ravi"; // allowed: the object's content changes
console.log(score, user.name);
```

```text
Output:
15 Ravi
```

> ⚠️ **Note:** `const` stops reassignment only. It does not freeze objects or arrays.

#### Data Types

**Definition / What is it?:**

English
A data type tells what kind of value is stored. JS has 7 primitive types and the object type.

Marathi
Data type वरून कोणत्या प्रकारची value साठवली आहे ते समजते. JS मध्ये 7 primitive types आणि object type आहे.

**Key Features / Why Use It:**

- **Primitive:** `string`, `number`, `bigint`, `boolean`, `undefined`, `symbol`, `null`
- **Object:** objects, arrays, functions
- **typeof:** operator that returns the type name

**Syntax:**

```javascript
// typeof value
```

**Example & Output:**

```javascript
console.log(typeof "Hi");
console.log(typeof 42);
console.log(typeof true);
console.log(typeof undefined);
console.log(typeof null);
console.log(typeof [1, 2]);
console.log(Array.isArray([1, 2]));
```

```text
Output:
string
number
boolean
undefined
object
object
true
```

> ⚠️ **Note:** `typeof null` returns `"object"`. This is a well-known old bug. Check arrays with `Array.isArray()`.

#### Type Conversion

**Definition / What is it?:**

English
Type conversion changes a value from one type to another, either by you (explicit) or automatically by JS (implicit).

Marathi
Type conversion म्हणजे value एका type मधून दुसऱ्या type मध्ये बदलणे. हे आपण स्वतः करतो (explicit) किंवा JS आपोआप करते (implicit).

**Key Features / Why Use It:**

- **Number():** converts to a number
- **String():** converts to text
- **Boolean():** converts to `true` or `false`
- **Falsy values:** `false`, `0`, `-0`, `0n`, `""`, `null`, `undefined`, `NaN`

**Syntax:**

```javascript
// Number(value); String(value); Boolean(value);
```

**Example & Output:**

```javascript
console.log(Number("25") + 5);
console.log("25" + 5);
console.log("25" - 5);
console.log(Boolean(""), Boolean("0"));
console.log(Number("abc"));
```

```text
Output:
30
255
20
false true
NaN
```

> ⚠️ **Note:** `+` joins text if either side is a string. Form input values are always strings.

#### Operators

**Definition / What is it?:**

English
Operators are symbols that perform actions on values, such as maths, comparison and logic.

Marathi
Operators म्हणजे values वर गणित, तुलना किंवा logic ची क्रिया करणारी चिन्हे.

**Key Features / Why Use It:**

| Group | Operators | Purpose |
| --- | --- | --- |
| Arithmetic | `+ - * / % **` | Maths |
| Assignment | `= += -= *= /=` | Store or update |
| Comparison | `== === != !== > < >= <=` | Compare |
| Logical | `&& \|\| !` | Combine conditions |
| Ternary | `? :` | Short if-else |

**Syntax:**

```javascript
// condition ? valueIfTrue : valueIfFalse
```

**Example & Output:**

```javascript
console.log(17 % 5, 2 ** 3);
console.log(5 == "5", 5 === "5");
console.log(true && false, true || false, !true);
const age = 20;
console.log(age >= 18 ? "Adult" : "Minor");
```

```text
Output:
2 8
true false
false true false
Adult
```

> ⚠️ **Note:** Prefer `===` and `!==`. `==` converts types before comparing and can surprise you.

#### Strings and Template Literals

**Definition / What is it?:**

English
A string is text. A template literal uses backticks and lets you insert values with `${ }`.

Marathi
String म्हणजे text. Template literal मध्ये backticks वापरतात आणि `${ }` ने values थेट text मध्ये टाकता येतात.

**Key Features / Why Use It:**

- **length:** number of characters
- **toUpperCase() / toLowerCase():** change case
- **trim():** remove outer spaces
- **includes():** check for text
- **slice():** take a part
- **split():** text to array
- **replaceAll():** replace every match

**Syntax:**

```javascript
// `text ${expression} text`
```

**Example & Output:**

```javascript
const lang = "  JavaScript  ".trim();
console.log(`I love ${lang}`);
console.log(lang.length, lang.toUpperCase());
console.log(lang.slice(0, 4), lang.includes("Script"));
console.log("a-b-c".split("-"));
console.log("a-b-c".replaceAll("-", "+"));
```

```text
Output:
I love JavaScript
10 JAVASCRIPT
Java true
[ 'a', 'b', 'c' ]
a+b+c
```

> ⚠️ **Note:** Strings are immutable. Methods return a new string and leave the original unchanged.

## 📘 CHAPTER 2 : Control Flow

### 📌 Part 1 : Decision Making

#### if, else if, else

**Definition / What is it?:**

English
`if` runs a block of code only when its condition is true.

Marathi
`if` मधील condition खरी असेल तरच तो code block चालतो.

**Key Features / Why Use It:**

- **if:** first condition
- **else if:** extra conditions
- **else:** runs when nothing else matches

**Syntax:**

```javascript
// if (condition) { ... } else if (condition) { ... } else { ... }
```

**Example & Output:**

```javascript
const marks = 72;
if (marks >= 75) {
  console.log("Distinction");
} else if (marks >= 60) {
  console.log("First Class");
} else {
  console.log("Keep practising");
}
```

```text
Output:
First Class
```

> ⚠️ **Note:** Conditions are checked from top to bottom. Put the strictest condition first.

#### switch Statement

**Definition / What is it?:**

English
`switch` compares one value against many fixed cases.

Marathi
`switch` एकाच value ची अनेक ठरलेल्या cases शी तुलना करतो.

**Key Features / Why Use It:**

- **case:** a possible match
- **break:** stops execution of the switch
- **default:** runs when no case matches

**Syntax:**

```javascript
// switch (value) { case x: ...; break; default: ...; }
```

**Example & Output:**

```javascript
const day = 6;
switch (day) {
  case 6:
  case 7:
    console.log("Weekend");
    break;
  default:
    console.log("Weekday");
}
```

```text
Output:
Weekend
```

> ⚠️ **Note:** Without `break`, execution falls into the next case. `switch` uses strict comparison (`===`).

### 📌 Part 2 : Loops

#### for, while, do...while

**Definition / What is it?:**

English
A loop repeats a block of code while a condition is true.

Marathi
Loop म्हणजे condition खरी असेपर्यंत तोच code पुन्हा पुन्हा चालवणे.

**Key Features / Why Use It:**

| Loop | Best used when | Runs at least once |
| --- | --- | --- |
| `for` | Count is known | No |
| `while` | Count is unknown | No |
| `do...while` | Body must run first | Yes |

**Syntax:**

```javascript
// for (start; condition; update) { ... }
// while (condition) { ... }
// do { ... } while (condition);
```

**Example & Output:**

```javascript
for (let i = 1; i <= 3; i++) console.log("for", i);

let n = 2;
while (n > 0) {
  console.log("while", n);
  n--;
}

let x = 10;
do {
  console.log("do", x);
} while (x < 5);
```

```text
Output:
for 1
for 2
for 3
while 2
while 1
do 10
```

> ⚠️ **Note:** Always update the loop variable, otherwise the loop may never end.

#### for...of, for...in, break, continue

**Definition / What is it?:**

English
`for...of` loops over values and `for...in` loops over object keys. `break` exits a loop and `continue` skips one round.

Marathi
`for...of` values वर आणि `for...in` object च्या keys वर फिरतो. `break` loop थांबवतो, तर `continue` फक्त चालू फेरी सोडतो.

**Key Features / Why Use It:**

- **for...of:** arrays, strings, Map, Set
- **for...in:** object property names
- **break:** stop the loop
- **continue:** go to the next round

**Syntax:**

```javascript
// for (const value of iterable) { ... }
// for (const key in object) { ... }
```

**Example & Output:**

```javascript
for (const n of [1, 2, 3, 4, 5]) {
  if (n === 2) continue;
  if (n === 4) break;
  console.log(n);
}

const car = { brand: "Tata", year: 2025 };
for (const key in car) console.log(key, car[key]);
```

```text
Output:
1
3
brand Tata
year 2025
```

> ⚠️ **Note:** Avoid `for...in` on arrays. Use `for...of` or array methods.

## 📘 CHAPTER 3 : Functions

### 📌 Part 1 : Function Basics

#### Function Declaration and Expression

**Definition / What is it?:**

English
A function is a reusable block of code that takes inputs and can return a result.

Marathi
Function म्हणजे पुन्हा पुन्हा वापरता येणारा code block. तो input घेतो आणि result परत देऊ शकतो.

**Key Features / Why Use It:**

- **Reusability:** write once, call many times
- **Parameters:** names in the definition
- **Arguments:** values passed in the call
- **return:** sends a result back and ends the function

**Syntax:**

```javascript
// function name(parameters) { return value; }
// const name = function (parameters) { return value; };
```

**Example & Output:**

```javascript
console.log(add(2, 3)); // works before the declaration (hoisting)

function add(a, b) {
  return a + b;
}

const square = function (n) {
  return n * n;
};
console.log(square(4));
```

```text
Output:
5
16
```

> ⚠️ **Note:** A function without `return` gives `undefined`. A function expression cannot be called before its line.

#### Arrow Functions

**Definition / What is it?:**

English
An arrow function is a shorter way to write a function using `=>`.

Marathi
Arrow function म्हणजे `=>` वापरून function लिहिण्याची छोटी पद्धत.

**Key Features / Why Use It:**

- **Short:** less code
- **Implicit return:** a one-line expression returns automatically
- **Lexical this:** uses `this` from the surrounding code

**Syntax:**

```javascript
// const name = (parameters) => expression;
// const name = (parameters) => { return value; };
```

**Example & Output:**

```javascript
const add = (a, b) => a + b;
const greet = name => `Hello, ${name}`;
const makeUser = name => ({ name });
console.log(add(4, 6));
console.log(greet("Neha"));
console.log(makeUser("Om"));
```

```text
Output:
10
Hello, Neha
{ name: 'Om' }
```

> ⚠️ **Note:** To return an object in one line, wrap it in `( )`. Do not use arrow functions as object methods that need `this`.

#### Default and Rest Parameters

**Definition / What is it?:**

English
A default parameter is used when no value is passed. A rest parameter collects extra arguments into an array.

Marathi
Value दिली नाही तर default parameter वापरला जातो. Rest parameter उरलेल्या सर्व arguments चा array बनवतो.

**Key Features / Why Use It:**

- **Default:** avoids `undefined` values
- **Rest:** accepts any number of arguments

**Syntax:**

```javascript
// function name(a = defaultValue, ...others) { }
```

**Example & Output:**

```javascript
function total(label = "Total", ...nums) {
  const sum = nums.reduce((s, n) => s + n, 0);
  return `${label}: ${sum}`;
}
console.log(total("Bill", 100, 50, 25));
console.log(total());
```

```text
Output:
Bill: 175
Total: 0
```

> ⚠️ **Note:** The rest parameter must be last. Defaults apply for `undefined`, not for `null`.

### 📌 Part 2 : How Functions Work

#### Scope and Hoisting

**Definition / What is it?:**

English
Scope decides where a variable can be accessed. Hoisting means declarations are registered before the code runs.

Marathi
Scope वरून variable कुठे वापरता येईल ते ठरते. Hoisting म्हणजे code चालण्यापूर्वी declarations ची नोंद होणे.

**Key Features / Why Use It:**

- **Global scope:** visible everywhere
- **Function scope:** visible inside the function
- **Block scope:** visible inside `{ }`
- **TDZ:** `let` and `const` cannot be used before their line

**Syntax:**

```text
Global scope
└── Function scope
    └── Block scope
```

**Example & Output:**

```javascript
const city = "Delhi";
function show() {
  const area = "Central";
  if (true) {
    const pin = 110001;
    console.log(city, area, pin);
  }
  console.log(typeof pin);
}
show();
console.log(a);
var a = 5;
```

```text
Output:
Delhi Central 110001
undefined
undefined
```

> ⚠️ **Note:** Avoid too many global variables. They can clash and cause hidden bugs.

#### Closures

**Definition / What is it?:**

English
A closure is a function that remembers variables from its outer function, even after the outer function has finished.

Marathi
Closure म्हणजे बाहेरचे function संपल्यानंतरही त्यातील variables लक्षात ठेवणारे function.

**Key Features / Why Use It:**

- **Private data:** hide variables
- **State:** remember values between calls
- **Factories:** create customised functions

**Syntax:**

```javascript
// function outer() { let data; return function inner() { /* uses data */ }; }
```

**Example & Output:**

```javascript
function createCounter() {
  let count = 0;
  return () => ++count;
}
const counter = createCounter();
console.log(counter());
console.log(counter());
console.log(createCounter()());
```

```text
Output:
1
2
1
```

> ⚠️ **Note:** Each call to the outer function creates a separate copy of its variables.

#### Callbacks and Higher-Order Functions

**Definition / What is it?:**

English
A callback is a function passed to another function. A higher-order function takes or returns a function.

Marathi
Callback म्हणजे दुसऱ्या function ला argument म्हणून दिलेले function. Function घेणाऱ्या किंवा परत देणाऱ्या function ला higher-order function म्हणतात.

**Key Features / Why Use It:**

- **Flexible:** change behaviour without changing the function
- **Common use:** array methods, events, timers

**Syntax:**

```javascript
// function doWork(input, callback) { return callback(input); }
```

**Example & Output:**

```javascript
function calculate(a, b, operation) {
  return operation(a, b);
}
console.log(calculate(6, 3, (x, y) => x * y));
console.log(calculate(6, 3, (x, y) => x - y));
```

```text
Output:
18
3
```

> ⚠️ **Note:** Pass the function itself (`greet`), not its result (`greet()`).

#### The this Keyword, call, apply, bind

**Definition / What is it?:**

English
`this` refers to an object decided by how a function is called. `call`, `apply` and `bind` let you set it yourself.

Marathi
Function कसे call केले यावरून `this` कोणता object दाखवेल ते ठरते. `call`, `apply` आणि `bind` ने `this` स्वतः ठरवता येते.

**Key Features / Why Use It:**

| Method | Runs immediately | Arguments |
| --- | --- | --- |
| `call` | Yes | Listed one by one |
| `apply` | Yes | As an array |
| `bind` | No, returns a new function | Listed one by one |

**Syntax:**

```javascript
// fn.call(obj, a, b); fn.apply(obj, [a, b]); const bound = fn.bind(obj);
```

**Example & Output:**

```javascript
function intro(greeting, mark) {
  return `${greeting}, I am ${this.name}${mark}`;
}
const person = { name: "Sara" };
console.log(intro.call(person, "Hi", "!"));
console.log(intro.apply(person, ["Hello", "."]));
const bound = intro.bind(person);
console.log(bound("Hey", "?"));
```

```text
Output:
Hi, I am Sara!
Hello, I am Sara.
Hey, I am Sara?
```

> ⚠️ **Note:** A method passed as a callback can lose `this`. Fix it with `bind` or an arrow wrapper.

## 📘 CHAPTER 4 : Arrays, Objects and Built-ins

### 📌 Part 1 : Arrays

#### Array Basics and Add/Remove Methods

**Definition / What is it?:**

English
An array is an ordered list of values. Its index starts at 0.

Marathi
Array म्हणजे क्रमाने ठेवलेली values ची यादी. तिचा index 0 पासून सुरू होतो.

**Key Features / Why Use It:**

| Method | Action | Changes original |
| --- | --- | --- |
| `push` / `pop` | Add / remove at end | Yes |
| `unshift` / `shift` | Add / remove at start | Yes |
| `splice` | Add or remove anywhere | Yes |
| `slice` | Copy a part | No |
| `concat` | Join arrays | No |

**Syntax:**

```javascript
// const list = [item1, item2];
// list.splice(startIndex, deleteCount, ...newItems);
```

**Example & Output:**

```javascript
const fruits = ["apple", "banana"];
fruits.push("mango");
fruits.unshift("kiwi");
console.log(fruits);
fruits.pop();
fruits.shift();
fruits.splice(1, 1, "grape");
console.log(fruits, fruits.length);
console.log(fruits.slice(0, 1), fruits.at(-1));
```

```text
Output:
[ 'kiwi', 'apple', 'banana', 'mango' ]
[ 'apple', 'grape' ] 2
[ 'apple' ] grape
```

> ⚠️ **Note:** `splice` changes the array but `slice` does not. Do not confuse them.

#### map, filter, reduce, forEach

**Definition / What is it?:**

English
These methods process every item of an array using a callback.

Marathi
या methods callback वापरून array मधील प्रत्येक item वर काम करतात.

**Key Features / Why Use It:**

| Method | Returns | Use |
| --- | --- | --- |
| `forEach` | `undefined` | Do an action |
| `map` | New array, same length | Transform |
| `filter` | New array, matching items | Select |
| `reduce` | Single value | Combine |

**Syntax:**

```javascript
// array.map((item, index) => newItem);
// array.filter(item => condition);
// array.reduce((total, item) => newTotal, startValue);
```

**Example & Output:**

```javascript
const nums = [1, 2, 3, 4];
nums.forEach(n => console.log(n));
console.log(nums.map(n => n * 10));
console.log(nums.filter(n => n % 2 === 0));
console.log(nums.reduce((sum, n) => sum + n, 0));
```

```text
Output:
1
2
3
4
[ 10, 20, 30, 40 ]
[ 2, 4 ]
10
```

> ⚠️ **Note:** Always give `reduce` a start value. An empty array without one throws an error.

#### Searching and Sorting

**Definition / What is it?:**

English
Array methods can find items, test conditions and arrange values in order.

Marathi
Array methods ने item शोधता येते, condition तपासता येते आणि values क्रमाने लावता येतात.

**Key Features / Why Use It:**

- **find / findIndex:** first match or its position
- **includes / indexOf:** check for a value
- **some / every:** any or all items pass
- **sort / toSorted:** sort in place or return a sorted copy

**Syntax:**

```javascript
// array.find(item => condition);
// array.toSorted((a, b) => a - b);
```

**Example & Output:**

```javascript
const nums = [40, 5, 100, 25];
console.log(nums.find(n => n > 30), nums.findIndex(n => n === 100));
console.log(nums.includes(5), nums.some(n => n > 90), nums.every(n => n > 10));
console.log(nums.toSorted());
console.log(nums.toSorted((a, b) => a - b));
console.log(nums);
```

```text
Output:
40 2
true true false
[ 100, 25, 40, 5 ]
[ 5, 25, 40, 100 ]
[ 40, 5, 100, 25 ]
```

> ⚠️ **Note:** Default sorting compares values as text. Pass `(a, b) => a - b` for numbers.

### 📌 Part 2 : Objects

#### Object Basics

**Definition / What is it?:**

English
An object stores related data as `key: value` pairs.

Marathi
Object मध्ये संबंधित माहिती `key: value` जोड्यांमध्ये साठवली जाते.

**Key Features / Why Use It:**

- **Dot notation:** `obj.key`
- **Bracket notation:** `obj["key"]`, useful for dynamic keys
- **Object.keys / values / entries:** get data as arrays

**Syntax:**

```javascript
// const obj = { key: value, method() { } };
```

**Example & Output:**

```javascript
const student = {
  name: "Kiran",
  marks: 88,
  info() {
    return `${this.name}: ${this.marks}`;
  }
};
student.city = "Nagpur";
delete student.city;
console.log(student.info());
console.log(Object.keys(student));
console.log(Object.entries({ a: 1, b: 2 }));
```

```text
Output:
Kiran: 88
[ 'name', 'marks', 'info' ]
[ [ 'a', 1 ], [ 'b', 2 ] ]
```

> ⚠️ **Note:** Objects are compared by reference. `{} === {}` is `false`.

#### Destructuring, Spread and Copying

**Definition / What is it?:**

English
Destructuring unpacks values into variables. Spread (`...`) expands an array or object.

Marathi
Destructuring ने array किंवा object मधील values वेगळ्या variables मध्ये घेता येतात. Spread (`...`) त्यांतील items उलगडतो.

**Key Features / Why Use It:**

- **Less code:** extract many values at once
- **Copy and merge:** build new arrays and objects
- **structuredClone:** makes a deep copy

**Syntax:**

```javascript
// const { key } = object;
// const [first, ...rest] = array;
// const copy = { ...object };
```

**Example & Output:**

```javascript
const { name, age = 18 } = { name: "Ira" };
const [first, ...rest] = [10, 20, 30];
console.log(name, age, first, rest);

const original = { a: 1, nested: { b: 2 } };
const shallow = { ...original };
const deep = structuredClone(original);
original.nested.b = 99;
console.log(shallow.nested.b, deep.nested.b);
```

```text
Output:
Ira 18 10 [ 20, 30 ]
99 2
```

> ⚠️ **Note:** Spread makes a shallow copy. Nested objects are still shared.

### 📌 Part 3 : Useful Built-ins

#### Map and Set

**Definition / What is it?:**

English
A `Map` stores key-value pairs with any type of key. A `Set` stores only unique values.

Marathi
`Map` मध्ये कोणत्याही type ची key वापरता येते. `Set` मध्ये फक्त unique values राहतात.

**Key Features / Why Use It:**

| Feature | Map | Set |
| --- | --- | --- |
| Stores | Key-value pairs | Unique values |
| Add | `set(k, v)` | `add(v)` |
| Check | `has(k)` | `has(v)` |
| Count | `size` | `size` |

**Syntax:**

```javascript
// const map = new Map(); const set = new Set(array);
```

**Example & Output:**

```javascript
const stock = new Map();
stock.set("pen", 10).set("book", 5);
console.log(stock.get("pen"), stock.has("bag"), stock.size);

const unique = [...new Set([1, 2, 2, 3, 3])];
console.log(unique);
```

```text
Output:
10 false 2
[ 1, 2, 3 ]
```

> ⚠️ **Note:** A `Set` treats two separate objects as different values, even if their contents match.

#### Math and Date

**Definition / What is it?:**

English
`Math` provides maths helpers and `Date` works with dates and time.

Marathi
`Math` गणितासाठी मदत करतो आणि `Date` तारीख व वेळ हाताळतो.

**Key Features / Why Use It:**

- **Math.round / floor / ceil:** rounding
- **Math.max / min:** largest or smallest
- **Math.random:** number from 0 up to, not including, 1
- **getFullYear / getMonth / getDate:** read date parts

**Syntax:**

```javascript
// Math.method(number);
// new Date(year, monthIndex, day);
```

**Example & Output:**

```javascript
console.log(Math.round(4.5), Math.floor(4.9), Math.ceil(4.1));
console.log(Math.max(3, 9, 1));
const dice = Math.floor(Math.random() * 6) + 1;
console.log(dice >= 1 && dice <= 6);
const d = new Date(2026, 0, 26);
console.log(d.getFullYear(), d.getMonth(), d.getDate());
```

```text
Output:
5 4 5
9
true
2026 0 26
```

> ⚠️ **Note:** Months are counted from 0, so January is `0`. Do not use `Math.random()` for passwords or security.

#### JSON

**Definition / What is it?:**

English
JSON is a text format used to store and exchange data.

Marathi
JSON हा data साठवण्यासाठी आणि पाठवण्यासाठी वापरला जाणारा text format आहे.

**Key Features / Why Use It:**

- **JSON.stringify:** object to text
- **JSON.parse:** text to object
- **Rules:** double-quoted keys, no functions, no comments

**Syntax:**

```json
{ "key": "value", "list": [1, 2, 3] }
```

**Example & Output:**

```javascript
const text = JSON.stringify({ id: 1, tags: ["js"] });
console.log(text);
const data = JSON.parse(text);
console.log(data.tags[0]);
```

```text
Output:
{"id":1,"tags":["js"]}
js
```

> ⚠️ **Note:** `JSON.parse` throws an error on invalid text. Use `try...catch` for outside data.

## 📘 CHAPTER 5 : Object-Oriented JavaScript

### 📌 Part 1 : Prototypes and Classes

#### Prototypes

**Definition / What is it?:**

English
Every object can inherit properties from another object called its prototype.

Marathi
प्रत्येक object त्याच्या prototype नावाच्या दुसऱ्या object कडून properties वारसाने घेऊ शकतो.

**Key Features / Why Use It:**

- **Sharing:** methods are reused by many objects
- **Prototype chain:** JS searches upward until found or `null`

```text
dog
└── animal
    └── Object.prototype
        └── null
```

**Syntax:**

```javascript
// const child = Object.create(parentObject);
```

**Example & Output:**

```javascript
const animal = { eats: true, walk() { return "walking"; } };
const dog = Object.create(animal);
dog.barks = true;
console.log(dog.eats, dog.walk());
console.log(Object.getPrototypeOf(dog) === animal);
console.log(Object.hasOwn(dog, "eats"));
```

```text
Output:
true walking
true
false
```

> ⚠️ **Note:** Never modify built-in prototypes such as `Array.prototype` in real projects.

#### Classes and Constructors

**Definition / What is it?:**

English
A class is a blueprint for creating objects. The `constructor` sets up each new object.

Marathi
Class म्हणजे objects बनवण्याचा आराखडा. `constructor` प्रत्येक नवीन object ची सुरुवातीची माहिती भरतो.

**Key Features / Why Use It:**

- **new:** creates an instance
- **Methods:** shared through the prototype
- **static:** belongs to the class itself

**Syntax:**

```javascript
// class Name { constructor(a) { this.a = a; } method() { } }
```

**Example & Output:**

```javascript
class User {
  static count = 0;
  constructor(name) {
    this.name = name;
    User.count++;
  }
  greet() {
    return `Hi ${this.name}`;
  }
}
const u1 = new User("Anu");
const u2 = new User("Dev");
console.log(u1.greet(), u2.greet(), User.count);
```

```text
Output:
Hi Anu Hi Dev 2
```

> ⚠️ **Note:** Classes must be declared before use and always need `new`.

#### Inheritance

**Definition / What is it?:**

English
Inheritance lets a child class reuse and extend a parent class using `extends`.

Marathi
Inheritance मुळे child class `extends` वापरून parent class चे गुण घेते आणि त्यात भर घालते.

**Key Features / Why Use It:**

- **extends:** create a child class
- **super():** call the parent constructor
- **Overriding:** replace a parent method

**Syntax:**

```javascript
// class Child extends Parent { constructor() { super(); } }
```

**Example & Output:**

```javascript
class Animal {
  constructor(name) { this.name = name; }
  speak() { return `${this.name} makes a sound`; }
}
class Cat extends Animal {
  speak() { return `${super.speak()}: meow`; }
}
console.log(new Cat("Mimi").speak());
```

```text
Output:
Mimi makes a sound: meow
```

> ⚠️ **Note:** In a child constructor, call `super()` before using `this`.

#### Encapsulation, Getters and Setters

**Definition / What is it?:**

English
Encapsulation hides internal data. Private fields start with `#`, and getters and setters control access.

Marathi
Encapsulation म्हणजे आतील data लपवणे. Private field `#` ने सुरू होते आणि getter, setter त्याचा वापर नियंत्रित करतात.

**Key Features / Why Use It:**

- **#field:** accessible only inside the class
- **get:** read like a property
- **set:** validate before saving

**Syntax:**

```javascript
// class A { #value; get value() { } set value(v) { } }
```

**Example & Output:**

```javascript
class Account {
  #balance = 0;
  get balance() { return this.#balance; }
  deposit(amount) {
    if (amount > 0) this.#balance += amount;
  }
}
const acc = new Account();
acc.deposit(500);
acc.deposit(-100);
console.log(acc.balance);
```

```text
Output:
500
```

> ⚠️ **Note:** A property with a getter but no setter cannot be assigned a new value.

## 📘 CHAPTER 6 : Errors, Modules and Modern Features

### 📌 Part 1 : Errors and Debugging

#### try, catch, finally, throw

**Definition / What is it?:**

English
Error handling lets your program deal with problems without stopping unexpectedly.

Marathi
Error handling मुळे अडचण आल्यावर program अचानक बंद न पडता ती सांभाळू शकतो.

**Key Features / Why Use It:**

- **try:** risky code
- **catch:** handles the error
- **finally:** always runs
- **throw:** raise your own error

| Error type | Cause |
| --- | --- |
| `SyntaxError` | Invalid code or JSON |
| `ReferenceError` | Variable does not exist |
| `TypeError` | Wrong operation for a type |
| `RangeError` | Value out of allowed range |

**Syntax:**

```javascript
// try { ... } catch (error) { ... } finally { ... }
```

**Example & Output:**

```javascript
function divide(a, b) {
  if (b === 0) throw new Error("Cannot divide by zero");
  return a / b;
}
try {
  divide(5, 0);
} catch (error) {
  console.log(error.message);
} finally {
  console.log("Done");
}
```

```text
Output:
Cannot divide by zero
Done
```

> ⚠️ **Note:** `try...catch` does not catch errors thrown later inside a timer callback. Do not leave `catch` empty.

#### Debugging and Strict Mode

**Definition / What is it?:**

English
Debugging means finding and fixing errors. Strict mode turns some silent mistakes into visible errors.

Marathi
Debugging म्हणजे चुका शोधून दुरुस्त करणे. Strict mode काही लपलेल्या चुका error म्हणून दाखवतो.

**Key Features / Why Use It:**

- **console.log / table / error:** inspect values
- **debugger:** pause in browser DevTools
- **"use strict":** automatic in modules and class bodies

**Syntax:**

```javascript
// "use strict";
// debugger;
```

**Example & Output:**

```javascript
"use strict";
try {
  total = 10;
} catch (error) {
  console.log(error.name);
}
```

```text
Output:
ReferenceError
```

> ⚠️ **Note:** Remove `debugger` lines and extra logs before publishing your code.

### 📌 Part 2 : Modules and Modern Syntax

#### ES Modules

**Definition / What is it?:**

English
Modules split code into separate files that share values with `export` and `import`.

Marathi
Modules मुळे code वेगवेगळ्या files मध्ये विभागता येतो आणि `export`, `import` ने तो share करता येतो.

**Key Features / Why Use It:**

- **Named export:** many per file, imported with `{ }`
- **Default export:** one per file
- **Own scope:** no accidental global variables

**Syntax:**

```javascript
// export const name = value;   export default fn;
// import fn, { name } from "./file.js";
```

**Example & Output:**

```javascript
// File: math.js
export const PI = 3.14;
export default function area(r) {
  return PI * r * r;
}
```

```javascript
// File: main.js
import area, { PI } from "./math.js";
console.log(PI, area(10)); // Output: 3.14 314
```

```html
<script type="module" src="main.js"></script>
```

> ⚠️ **Note:** Browser modules need a local server. Opening the file directly with `file://` usually fails.

#### Optional Chaining and Nullish Coalescing

**Definition / What is it?:**

English
`?.` safely reads a property that may be missing. `??` gives a fallback only for `null` or `undefined`.

Marathi
`?.` नसलेली property error न देता वाचतो. `??` फक्त `null` किंवा `undefined` असेल तेव्हा पर्यायी value देतो.

**Key Features / Why Use It:**

| Expression | Fallback used for |
| --- | --- |
| `a \|\| b` | Any falsy value |
| `a ?? b` | Only `null` or `undefined` |

**Syntax:**

```javascript
// object?.property ?? fallback
```

**Example & Output:**

```javascript
const user = { profile: { likes: 0 } };
console.log(user.address?.city);
console.log(user.profile.likes || 10);
console.log(user.profile.likes ?? 10);
```

```text
Output:
undefined
10
0
```

> ⚠️ **Note:** Do not add `?.` everywhere. It can hide real bugs.

#### Iterators and Generators

**Definition / What is it?:**

English
A generator is a function that can pause with `yield` and resume later.

Marathi
Generator म्हणजे `yield` वर थांबून नंतर तिथूनच पुढे चालू होणारे function.

**Key Features / Why Use It:**

- **function*:** declares a generator
- **next():** gets the next value
- **Lazy:** values are produced only when needed

**Syntax:**

```javascript
// function* name() { yield value; }
```

**Example & Output:**

```javascript
function* ids() {
  let id = 1;
  while (true) yield id++;
}
const gen = ids();
console.log(gen.next().value, gen.next().value);

function* colors() { yield "red"; yield "blue"; }
console.log([...colors()]);
```

```text
Output:
1 2
[ 'red', 'blue' ]
```

> ⚠️ **Note:** Never spread an endless generator. The program will not finish.

#### Regular Expressions

**Definition / What is it?:**

English
A regular expression (regex) is a pattern used to search, check or replace text.

Marathi
Regex म्हणजे text मध्ये शोधणे, तपासणे किंवा बदलणे यासाठी वापरला जाणारा pattern.

**Key Features / Why Use It:**

| Symbol | Meaning |
| --- | --- |
| `\d` | Digit |
| `\w` | Letter, digit or underscore |
| `+` | One or more |
| `^` / `$` | Start / end |
| `g` / `i` | All matches / ignore case |

**Syntax:**

```javascript
// const regex = /pattern/flags;
```

**Example & Output:**

```javascript
const pin = /^\d{6}$/;
console.log(pin.test("411001"), pin.test("41A001"));
console.log("Order 12 and 45".match(/\d+/g));
console.log("JS js".replace(/js/gi, "JavaScript"));
```

```text
Output:
true false
[ '12', '45' ]
JavaScript JavaScript
```

> ⚠️ **Note:** Keep patterns simple. A form check in the browser does not replace server validation.

## 📘 CHAPTER 7 : DOM, Events and Browser Storage

### 📌 Part 1 : Working with the DOM

#### DOM and Selecting Elements

**Definition / What is it?:**

English
The DOM (Document Object Model) is the browser's tree of objects for a web page. JS uses it to read and change the page.

Marathi
DOM म्हणजे web page ची browser ने तयार केलेली objects ची tree. JS त्याद्वारे page वाचते आणि बदलते.

**Key Features / Why Use It:**

```text
document
└── html
    ├── head
    │   └── title
    └── body
        ├── h1
        └── ul
            └── li
```

| Method | Returns |
| --- | --- |
| `getElementById` | One element or `null` |
| `querySelector` | First CSS match or `null` |
| `querySelectorAll` | All CSS matches (NodeList) |

**Syntax:**

```javascript
// document.querySelector("cssSelector");
```

**Example & Output:**

```html
<h1 id="title">Menu</h1>
<ul><li class="item">Tea</li><li class="item">Coffee</li></ul>
<script>
  console.log(document.getElementById("title").textContent); // Output: Menu
  console.log(document.querySelector(".item").textContent); // Output: Tea
  console.log(document.querySelectorAll(".item").length); // Output: 2
</script>
```

> ⚠️ **Note:** If nothing matches, `querySelector` returns `null`. Run scripts after the elements exist.

#### Changing, Creating and Removing Elements

**Definition / What is it?:**

English
JS can change text, attributes and classes, and can add or remove elements.

Marathi
JS ने text, attributes आणि classes बदलता येतात, तसेच elements जोडता किंवा काढता येतात.

**Key Features / Why Use It:**

- **textContent:** set plain text
- **classList:** add, remove, toggle classes
- **setAttribute:** set an attribute
- **createElement / append / remove:** build or delete elements

**Syntax:**

```javascript
// const el = document.createElement("tag"); parent.append(el); el.remove();
```

**Example & Output:**

```html
<ul id="list"><li>Old</li></ul>
<script>
  const list = document.querySelector("#list");
  const li = document.createElement("li");
  li.textContent = "New";
  li.classList.add("active");
  list.append(li);
  list.firstElementChild.remove();
  console.log(list.innerHTML); // Output: <li class="active">New</li>
</script>
```

> ⚠️ **Note:** Never put user input into `innerHTML`. It allows script injection (XSS). Use `textContent`.

### 📌 Part 2 : Events

#### Event Listeners

**Definition / What is it?:**

English
An event is something that happens on the page. A listener runs a function when it occurs.

Marathi
Page वर घडणाऱ्या क्रियेला event म्हणतात. ती घडल्यावर listener एक function चालवतो.

**Key Features / Why Use It:**

| Event | Fires when |
| --- | --- |
| `click` | Element is clicked |
| `input` | Field value changes while typing |
| `submit` | Form is submitted |
| `keydown` | Key is pressed |

**Syntax:**

```javascript
// element.addEventListener("eventName", event => { });
```

**Example & Output:**

```html
<button id="btn">Click me</button>
<script>
  const btn = document.querySelector("#btn");
  let clicks = 0;
  btn.addEventListener("click", () => {
    clicks++;
    console.log(`Clicked ${clicks}`);
  });
  btn.click(); // Output: Clicked 1
  btn.click(); // Output: Clicked 2
</script>
```

> ⚠️ **Note:** To remove a listener, pass the same function reference to `removeEventListener`.

#### Bubbling and Event Delegation

**Definition / What is it?:**

English
Most events bubble from the target up to its parents. Delegation uses one parent listener for many children.

Marathi
बहुतेक events target पासून parent कडे वर जातात. Delegation मध्ये अनेक children साठी parent वर एकच listener लावतात.

**Key Features / Why Use It:**

- **Efficient:** one listener instead of many
- **Dynamic:** works for items added later
- **event.target:** element where the event started

`child` → `parent` → `body` → `document`

**Syntax:**

```javascript
// parent.addEventListener("click", e => { if (e.target.matches("selector")) { } });
```

**Example & Output:**

```html
<ul id="menu"><li>Home</li><li>About</li></ul>
<script>
  const menu = document.querySelector("#menu");
  menu.addEventListener("click", e => {
    if (e.target.matches("li")) console.log(e.target.textContent);
  });
  menu.lastElementChild.click(); // Output: About
</script>
```

> ⚠️ **Note:** `event.stopPropagation()` stops bubbling. Use it only when really needed.

#### Forms and Validation

**Definition / What is it?:**

English
JS reads form values and checks them before the data is used.

Marathi
Data वापरण्यापूर्वी JS form मधील values वाचते आणि तपासते.

**Key Features / Why Use It:**

- **submit event:** handle the whole form
- **preventDefault():** stop the page reload
- **value:** current input text

**Syntax:**

```javascript
// form.addEventListener("submit", e => { e.preventDefault(); });
```

**Example & Output:**

```html
<form id="form"><input id="name" value="  "><button>Save</button></form>
<script>
  const form = document.querySelector("#form");
  const input = document.querySelector("#name");
  form.addEventListener("submit", e => {
    e.preventDefault();
    const name = input.value.trim();
    console.log(name ? `Saved ${name}` : "Name is required");
  });
  form.requestSubmit(); // Output: Name is required
  input.value = "Meera";
  form.requestSubmit(); // Output: Saved Meera
</script>
```

> ⚠️ **Note:** Browser validation can be bypassed. Always validate again on the server.

### 📌 Part 3 : Browser Storage

#### localStorage and sessionStorage

**Definition / What is it?:**

English
Web Storage saves key-value text data in the browser.

Marathi
Web Storage browser मध्ये key-value स्वरूपात text data साठवते.

**Key Features / Why Use It:**

| Feature | localStorage | sessionStorage |
| --- | --- | --- |
| Lasts until | Deleted | Tab is closed |
| Value type | String | String |

**Syntax:**

```javascript
// localStorage.setItem(key, value); localStorage.getItem(key);
```

**Example & Output:**

```html
<script>
  localStorage.setItem("prefs", JSON.stringify({ theme: "dark" }));
  const prefs = JSON.parse(localStorage.getItem("prefs"));
  console.log(prefs.theme); // Output: dark
  localStorage.removeItem("prefs");
  console.log(localStorage.getItem("prefs")); // Output: null
</script>
```

> ⚠️ **Note:** Never store passwords or sensitive tokens here. Any script on the page can read them.

## 📘 CHAPTER 8 : Asynchronous JavaScript

### 📌 Part 1 : Async Basics

#### Event Loop

**Definition / What is it?:**

English
JS runs one piece of code at a time. The event loop runs waiting tasks when the call stack is empty.

Marathi
JS एका वेळी एकच काम करते. Call stack रिकामा झाल्यावर event loop थांबलेली कामे चालवतो.

**Key Features / Why Use It:**

- **Call stack:** code running now
- **Microtasks:** promise callbacks, run first
- **Tasks:** timers and events, run after

```text
Call stack (synchronous code)
↓
All microtasks
↓
One task (timer or event)
↓
Repeat
```

**Syntax:**

```javascript
// synchronous → Promise.then → setTimeout
```

**Example & Output:**

```javascript
console.log("1 Start");
setTimeout(() => console.log("4 Timeout"), 0);
Promise.resolve().then(() => console.log("3 Promise"));
console.log("2 End");
```

```text
Output:
1 Start
2 End
3 Promise
4 Timeout
```

> ⚠️ **Note:** A long loop blocks everything, including clicks and screen updates.

#### Timers

**Definition / What is it?:**

English
Timers run a function later (`setTimeout`) or repeatedly (`setInterval`).

Marathi
Timers function नंतर एकदा (`setTimeout`) किंवा ठराविक अंतराने पुन्हा पुन्हा (`setInterval`) चालवतात.

**Key Features / Why Use It:**

- **clearTimeout:** cancel a timeout
- **clearInterval:** stop an interval
- **Delay:** given in milliseconds

**Syntax:**

```javascript
// const id = setInterval(callback, delay); clearInterval(id);
```

**Example & Output:**

```javascript
let count = 3;
const id = setInterval(() => {
  console.log(count--);
  if (count === 0) {
    clearInterval(id);
    console.log("Go!");
  }
}, 100);
```

```text
Output:
3
2
1
Go!
```

> ⚠️ **Note:** The delay is a minimum, not an exact time.

### 📌 Part 2 : Promises and async/await

#### Promises

**Definition / What is it?:**

English
A promise is an object for a result that will be available later.

Marathi
Promise म्हणजे भविष्यात मिळणाऱ्या result साठीचा object.

**Key Features / Why Use It:**

- **States:** pending, fulfilled, rejected
- **then / catch / finally:** handle the result
- **Chaining:** run steps in order

| Combinator | Result |
| --- | --- |
| `Promise.all` | All succeed, or first failure |
| `Promise.allSettled` | Status of every promise |
| `Promise.race` | First to settle |
| `Promise.any` | First to succeed |

**Syntax:**

```javascript
// new Promise((resolve, reject) => { }).then(fn).catch(fn);
```

**Example & Output:**

```javascript
const check = n =>
  new Promise((resolve, reject) => {
    n > 0 ? resolve(n) : reject(new Error("Not positive"));
  });

check(5)
  .then(v => v * 2)
  .then(v => console.log(v))
  .then(() => check(-1))
  .catch(e => console.log(e.message))
  .finally(() => console.log("Finished"));
```

```text
Output:
10
Not positive
Finished
```

> ⚠️ **Note:** Return the next promise inside `then`, otherwise the chain will not wait for it.

#### async and await

**Definition / What is it?:**

English
`async` and `await` let you write promise code that reads like normal step-by-step code.

Marathi
`async` आणि `await` मुळे promise चा code साध्या क्रमवार code सारखा लिहिता येतो.

**Key Features / Why Use It:**

- **async:** the function returns a promise
- **await:** pauses that function until the promise settles
- **try...catch:** handles errors

**Syntax:**

```javascript
// async function name() { const result = await promise; }
```

**Example & Output:**

```javascript
const wait = (ms, value) =>
  new Promise(resolve => setTimeout(() => resolve(value), ms));

async function run() {
  const a = await wait(100, "Tea");
  console.log(a);
  const [b, c] = await Promise.all([wait(100, "Milk"), wait(50, "Sugar")]);
  console.log(b, c);
}
run();
console.log("Ordering...");
```

```text
Output:
Ordering...
Tea
Milk Sugar
```

> ⚠️ **Note:** Use `Promise.all` for independent work. Awaiting one by one is slower.

#### Fetch API

**Definition / What is it?:**

English
`fetch` requests data from a server and returns a promise.

Marathi
`fetch` server कडून data मागवतो आणि promise परत देतो.

**Key Features / Why Use It:**

| HTTP method | Use |
| --- | --- |
| `GET` | Read data |
| `POST` | Create data |
| `PUT` / `PATCH` | Replace / update |
| `DELETE` | Remove |

**Syntax:**

```javascript
// const res = await fetch(url, { method, headers, body });
// const data = await res.json();
```

**Example & Output:**

```javascript
async function loadUser() {
  try {
    // A data: URL works offline. Replace it with your API address.
    const res = await fetch('data:application/json,{"name":"Asha"}');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const user = await res.json();
    console.log(res.status, user.name);
  } catch (error) {
    console.log("Failed:", error.message);
  }
}
loadUser();
```

```text
Output:
200 Asha
```

> ⚠️ **Note:** `fetch` does not reject on `404` or `500`. Always check `res.ok`.

#### Debouncing

**Definition / What is it?:**

English
Debouncing delays a function until calls stop for a set time.

Marathi
Debouncing मध्ये सतत होणारे calls ठराविक वेळ थांबल्यावरच function चालते.

**Key Features / Why Use It:**

- **Search box:** send one request after typing stops
- **Performance:** fewer repeated operations

**Syntax:**

```javascript
// const debounced = debounce(fn, delay);
```

**Example & Output:**

```javascript
function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
const search = debounce(q => console.log("Searching:", q), 100);
search("j");
search("ja");
search("java");
```

```text
Output:
Searching: java
```

> ⚠️ **Note:** Create the debounced function once, not inside the event handler.

## 💻 Mini Projects

### Project 1 : To-Do List App

Build a task manager that runs in the browser.
It practises the DOM, events, arrays and `localStorage`.

**Features to Implement**

- [ ] Add a task with a form
- [ ] Mark a task as complete
- [ ] Delete a task using event delegation
- [ ] Save and reload tasks with `localStorage`

### Project 2 : Quiz Game

Create a multiple-choice quiz with a score.
It practises objects, functions, conditions and timers.

**Features to Implement**

- [ ] Store questions in an array of objects
- [ ] Show one question at a time
- [ ] Add a countdown timer
- [ ] Display the final score and a restart button

### Project 3 : Weather Dashboard

Show weather for a searched city using a public API.
It practises `fetch`, `async`/`await` and error handling.

**Features to Implement**

- [ ] Search by city name
- [ ] Show temperature and condition
- [ ] Display loading and error messages
- [ ] Remember the last searched city

### Project 4 : Expense Tracker

Track income and spending with a running balance.
It practises classes, `reduce`, `filter` and form validation.

**Features to Implement**

- [ ] Add income and expense entries
- [ ] Calculate balance with `reduce`
- [ ] Filter entries by category
- [ ] Validate empty or negative amounts
