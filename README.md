# Aragorn Pre-Flight Budgeter

**Model-Aware Token Estimation Tool**

---

## Overview

Aragorn Pre-Flight Budgeter is a lightweight web application that helps you **estimate how many tokens your prompt will use before sending it to an AI model**.

This is especially useful when working with large prompts, multiple files, or strict context limits.

Unlike simple “character count ÷ 4” tools, this project uses a **calibrated estimation system** that:

* Adapts to different **AI model families**
* Accounts for different **content types** (code, JSON, markdown, etc.)
* Provides:

  * A **best estimate**
  * A **safe upper bound** (to avoid going over limits)
  * A **lower bound** (for optimization insight)

---

## Who is this for?

You can use this tool even if you're not a developer.

It’s useful if you:

* Use AI tools (ChatGPT, Claude, etc.)
* Work with long prompts or multiple files
* Want to avoid “context limit exceeded” errors
* Need predictable token budgeting

---

## Key Features

### 1. Multi-Model Awareness

Select a model like:

* GPT series
* Llama
* Qwen

The system automatically maps it to a **model profile** behind the scenes.

---

### 2. File-Based Context Simulation

You can:

* Add multiple files
* Toggle which ones are included
* See how each file affects total tokens

---

### 3. Smart Content Handling

Each file is treated differently depending on type:

* Code
* Markdown
* JSON
* Plain text

This improves accuracy significantly.

---

### 4. Token Prediction Range

You don’t just get one number:

* **Closest Prediction** → most realistic estimate
* **Min** → optimistic lower bound
* **Max Limit** → safe upper bound (important)

---

### 5. Optional Exact Mode

Toggle:

```
Request Exact Tokenizer
```

If supported, it will attempt to use a real tokenizer instead of estimation.

---

## Tech Stack

* Next.js (App Router)
* React
* TypeScript
* CodeMirror (editor)
* Custom token estimation engine

---

## Installation Guide (Simple)

No `.env` setup required.

### 1. Clone the project

```bash
git clone <your-repo-url>
cd <your-project-folder>
```

---

### 2. Install dependencies

```bash
npm install
```

---

### 3. Run the development server

```bash
npm run dev
```

Then open:

```
http://localhost:3000
```

---

### 4. Build for production

```bash
npm run build
npm start
```

---

## How to Use

### Step 1: Select a Model

Choose from the dropdown (e.g., GPT-4o, Llama 3, Qwen 2.5)

---

### Step 2: Add Files

* Toggle checkboxes to include/exclude files
* Click a file to edit its content

---

### Step 3: Write Your Prompt

Type your main instruction in the textarea

Example:

```
Explain the auth logic.
```

---

### Step 4: Read the Results

On the right panel:

* **Big number** = estimated tokens
* **Min** = lower bound
* **Max Limit** = safe upper bound

Each item shows:

* Token count
* Content type
* Byte size
* Notes (if applicable)

---

## How It Works (Simple Explanation)

Instead of guessing blindly, the system:

1. Measures the **byte size** of your text
2. Identifies the **content type** (code, JSON, etc.)
3. Maps your model to a **model family**
4. Uses a **calibrated ratio (bytes per token)**
5. Computes:

   * Estimated tokens
   * Safe upper bound
   * Lower bound

This makes it:

* Fast
* Lightweight
* Surprisingly accurate

---

## Project Structure (Simplified)

```
/app/page.tsx
  TokenReceipt.tsx     → Main UI

/helpers
  token-estimator.ts   → Core logic

/types
  index.ts             → Type definitions
```

---

## Important Notes

* This is an **estimator**, not a guaranteed exact count
* Tokenization differs between AI models
* Always rely on **Max Limit** if you need safety

---

## Limitations

* Exact tokenizer support depends on implementation
* Mixed content (code + text + JSON) may vary slightly
* Non-English text may have different token behavior

---

## Future Improvements

* Better exact tokenizer integration
* Custom calibration profiles
* File upload support
* API version

---

## Summary

This tool helps you:

* Avoid token overflows
* Understand prompt cost
* Build safer AI workflows

Run it locally, paste your prompt, and instantly see how “expensive” it is in tokens.

---


