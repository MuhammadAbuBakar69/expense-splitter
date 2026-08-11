# Expense Splitter - React Vite Starter

An intuitive bill-splitting application built with React and vanilla CSS. Easily track group expenses, see individual net balances, and calculate optimal settlement payments among friends.

## Features

- **Manage Friends**: Add or remove members in your group.
- **Add Expenses**: Track title, amount, payer, category, and choose who shares the cost.
- **Automated Settlement Calculations**: Minimizes the total number of transactions needed to settle all group debts using a greedy algorithm.
- **Visual Balances**: Instantly see who is owed money and who owes money.
- **LocalStorage Persistence**: Saves your data in the browser automatically.
- **Clean Modern UI**: Responsive design with tabbed navigation and interactive chips.

## Quick Start (Vite)

1. Create a Vite React project (or use an existing template):
   ```bash
   npm create vite@latest expense-splitter -- --template react
   cd expense-splitter
   npm install
   ```

2. Replace `src/App.jsx` with `expense-splitter_App.jsx` and `src/App.css` with `expense-splitter_App.css`.

3. Ensure `import './App.css'` is present at top of `App.jsx`.

4. Run the development server:
   ```bash
   npm run dev
   ```

## Key Technologies

- **React**: Functional components, `useState`, `useEffect`.
- **Vanilla CSS**: CSS Custom Properties, Flexbox, CSS Grid.
- **LocalStorage API**: Offline browser persistence.
