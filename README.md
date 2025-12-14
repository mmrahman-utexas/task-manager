# TaskMaster
A collaborative task managing web-application.

## Description
TaskMaster is a collaborative task managing web-application that allows users to create, personalize, and share tasks with other members of their team. 

## Installation
TaskMaster uses the following tech stack: PostgreSQL, FastAPI, React.js, and Node.js. 

### Install Dependencies
- Install Node.js (https://nodejs.org/)
- Install Reactstrap/Bootstrap (https://reactstrap.github.io/)
- Install Python3 if not already installed (https://www.python.org/downloads/)
- Install Python packages: 
    - "pip install -r \[root\]/requirements.txt" (pip3 for Mac)
- Install Postgres & pgAdmin (https://www.postgresql.org/download/)

### Postgres Setup
Using pgAdmin create a new user and password (keep track of these for later). __Be sure to check the box for “User Can Login” on the Privileges tab__. Next, create a new database with your new user (or existing if you prefer) as the owner (again keep track of the name). 

Within the config directory, create a new file named `db.yml`. Copy the following template: 
```
host:       [host]  
database:   [database]  
user:       [user]  
password:   [password]  
port:       [port]
```
Replace the bracketed statements with your Postgres data (host and port refer to the database server). For local applications, use localhost and 5432 for the host and port, respectively. This file stores your credentials so the application back-end can access your database. 
 
> ___IMPORTANT___: If you are using a version control system like Git, ___DO NOT UPLOAD THIS FILE___. Add this file to your .gitignore or equivalent config file. `db.yml` stores your user information and should only ever be stored locally on the machine deploying the server.


### Deployment
Deploy the API via uvicorn (Mac users should use `python3`):  
```
python -m uvicorn src.server:app --host [host] --port [port]
```
Use whatever host/ports are most appropriate for your machine and purposes. For local use, you may use 0.0.0.0 (localhost) for the host and 5000 for the port.

> __NOTE:__ If using host/ports other than localhost and 5000 for the back-end, you must change the respective value in react/src/assets/config.json.

Deploy the Node.js server using whatever method is most appropriate for your application. Running `npm run dev` in the "react" directory will deploy the server to http://localhost:5173, which can be useful for local deployments. For public access, refer to a suitable online guide (e.g. https://www.geeksforgeeks.org/node-js/deploying-node-js-applications/).

## Usage
### Account Creation and Login
Account creation and login is straight-forward. To create a new account, on the landing page click the `Create Account` button. In the subsequent pop-up, enter in your user information. Passwords are hashed and stored using argon2's PasswordHasher.

> __Restrictions:__ Usernames and email addresses must be unqiue, meaning that no two users can have the same username, and only one user can be created per email address. The usernames of "admin", "login", and "stats" are reserved for the API and are not valid usernames. Emails must contain the "@" and "." symbols in order for it to be considered a valid email address.

Upon creating an account you will be automatically logged in and redirected to the dashboard page. To log off, click the `Logoff` button in the top right corner. To log back in, enter in your username and click `Login`.

### Dashboard
The dashboard gives a quick overview of your upcoming and overdue tasks. To view all of your tasks on the dashboard, click the `See More` button at the bottom of the screen.

### Navigating the Application
To navigate to other pages within the application, refer to the NavBar at the top of the screen. Simply click on the page you wish to navigate to (clicking the TaskMaster icon will redirect you back to your dashboard).

### Tasks & Tasklists
All tasks in TaskMaster belong to a tasklist. Upon creating an account, a default task list should be created for you (if not, you can still create one). Think of them as files to store your tasks in.

#### Tasklists
Tasklists provide a way to easily manage and share tasks between users. All users within a group (see below) will be able to see and complete tasks within a shared tasklist. 

To create a new tasklist, navigate to the `Tasks` page and click `Create Tasklist`. Enter the name for the list (and a group if desired), and click `Create Tasklist`. Your new tasklist should now be created and ready to assign tasks to.

> __Note:__ Note that tasklists can only be shared with up to one group each.

#### Tasks
Tasks in this application are straight-forward. To create one, click `Add Task` in the `Tasks` page. Enter in your desired information (task name, description, etc.) and click `Create Task` at the bottom of the page. 

> __Note:__ Remember to assign your new task to a tasklist!

To edit a task, simply click on the task you wish to edit in the table at the bottom of the `Tasks` page. Use the filters to search for and find your desired task. Alternatively, you can also edit tasks from the dashboard. 

#### Tags
Tags are an additional feature to help organize tasks. They are a way to easily filter tasks to better organize them. To create a new tag, simply click `Create Tag` in the `Tasks` page, enter a name and color for the tag, then click `Create Tag`. You will then be able to assign tags to tasks when editing.

### Groups
Groups are how users collaborate with other users to complete tasks. Users can create and add members to groups. To create a new group, navigate to the `Groups` page and click `Create Group` on the right side of the page. Choose a name for the group, add in desire members, and add any desired tasklists to the group (select multiple using Ctrl/Cmd+Click).

> __Note:__ To add users to a group, users must know the exact username of who they are adding. Adding users via email is not supported.

Managers of groups can add members, as well as delete the group. Non-managers can only view the members of groups they are a part of.

### Statistics
The statistics page displays several metrics of performance, including tasks completed, groups managed, etc. To navigate to it, click the `Stats` button in the NavBar.

### Admin
For admin accounts, an additional tab will appear in the NavBar at the top of the screen. Clicking it will take you to the `Admin` page. From here, admins can ban, suspend, or promote individual users. 

Suspension of a user is a temporary "timeout," preventing the user from using the application until their suspension expires. Banning a user is an indefinite suspension and must be manually undone by an admin to allow access again.

> __Note:__ To prevent abuse, __admins are not allowed to alter the permissions of other admins via the application__. If you must alter the permissions of an admin, contact the curators of the database (if not yourself) and have them alter them directly.

An admin account will be provided to you on startup.  
<span style="color:grey">(For SWEN-610 this is username: admin, password: admin123)</span>.

## Roles
As of this version, there are three roles: user, moderator, and admin. Moderators have all the permissions of users as well as limited access to administration tools. Admins have all the permissions of moderators and have access to all of the administration tools.

Moderators can moderate user groups and can view all user data (except passwords of course). Admins can also moderate groups and also have the ability to modify user and moderator permissions.

## Support
For any questions, please contact Connor Novak (cjn7005@rit.edu) or Mesbahur Rahman (mr6271@rit.edu). 

## Authors and acknowledgment
Created by Connor Novak & Mesbahur Rahman as a project for SWEN-610. Supervised by Dr. Christian Newman, Department of Software Engineering.