# Study Planner

A responsive study task planner made with plain HTML, CSS, and vanilla JavaScript. Tasks are stored in the browser with localStorage. No account, backend, build tool, or external library is needed.

## Features

- Create, view, edit, complete, reopen, and delete study tasks
- Task title, subject, due date, priority, and optional notes
- Search, filter by subject, priority, and status, and sort by due date
- Dashboard counts for total tasks, due today, completed tasks, and completion rate
- Calendar and upcoming deadline panel
- Sample tasks on first launch
- Responsive layout and accessible form labels, buttons, and dialogs

## Run locally

1. Open a terminal in this folder.
2. Start a local web server:

~~~bash
python3 -m http.server 8000
~~~

3. Open http://localhost:8000 in your browser.

You can also open index.html directly. A local server is recommended for consistent browser storage behavior.

## Files

- index.html: page structure and form dialogs
- style.css: responsive visual design
- script.js: CRUD behavior, filtering, calendar, and localStorage persistence

## Data storage

Tasks are stored in the current browser and device under the key studyPlanner.tasks.v1. Clearing browser site data removes saved tasks. There is no server sync.

## Manual CRUD walkthrough

- **Create:** choose Add a task, enter a title, subject, and date, then save.
- **Read:** browse the task list or select a task title to open its details.
- **Update:** use the row menu and choose Edit task, or mark a task done/reopen it.
- **Delete:** use the row menu and confirm deletion.
- **Persistence:** refresh the page and confirm your task remains.

## GitHub upload

1. Create a new empty repository on GitHub.
2. In this folder, initialize Git and commit the files:

~~~bash
git init
git add index.html style.css script.js README.md
git commit -m "Add Study Planner app"
~~~

3. Connect your new repository and push the branch. Replace the URL with your own repository URL:

~~~bash
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git branch -M main
git push -u origin main
~~~

## Suggested assignment screenshots

- Main dashboard with sample tasks and summary counts
- Add task form
- Task details view
- Edited or completed task in the list
- Empty or filtered search results
