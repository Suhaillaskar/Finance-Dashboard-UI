# Finance Dashboard UI

A simple static finance dashboard built with vanilla HTML, CSS, and JavaScript.

## Features

- Summary cards for Total Balance, Income, and Expenses
- Time-based balance trend using an SVG line chart
- Category spending breakdown bars
- Transaction list with search, type filter, and sorting
- Role toggle: Viewer and Admin
- Admin-only transaction add form and edit action
- Local storage persistence for transactions and selected role
- Responsive layout for mobile and desktop
- Light/dark theme toggle

## Setup

1. Open `finance-dashboard/index.html` in a browser.
2. No build step required.

## Usage

- Switch between `Viewer` and `Admin` using the role dropdown.
- Filter transactions by type or search keywords.
- Admins can add new transactions and edit existing entries.
- Theme toggle switches between light and dark UI.

## Notes

This project uses mock transaction data in `script.js` and persists changes in browser `localStorage`.
