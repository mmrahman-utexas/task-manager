# TaskMaster
A collaborative task managing web-application.

## Description
TaskMaster is a collaborative task managing web-application that allows users to create, personalize, and share tasks with other members of their team. 

## Installation
TaskMaster uses the following tech stack: PostgreSQL, FastAPI, React.js, Node.js. 

### Dependencies
- Install Node.js (https://nodejs.org/)
- Install Reactstrap/Bootstrap (https://reactstrap.github.io/)
- Install Python3 if not already installed (https://www.python.org/downloads/)
- Install Python packages: 
    - "pip install -r \[root\]/requirements.txt" (pip3 for Mac)
- Install Postgres & pgAdmin (https://www.postgresql.org/download/)

### Postgres Setup
Using pgAdmin create a new user and password (keep track of these for later). _Be sure to check the box for “User Can Login” on the Privileges tab_. Next, create a new database with your new user (or existing if you prefer) as the owner (again keep track of the name). 

Within the config directory, create a new file named `db.yml`. Copy the following template: 
```
host: [hostname]  
database: [database]  
user: [user]  
password: [password]  
port: 5432
```
Replace the bracketed statements with your Postgres data (hostname is the hostname of the database server). This file stores your credentials so the application backend can access your database. 
 
> ___IMPORTANT___: If you are using a version control system like Git, ___DO NOT UPLOAD THIS FILE___. Add this file to your .gitignore or equivalent config file. `db.yml` stores your user information and should only ever be stored locally on the machine deploying the server.


### Deployment
Deploy the api using uvicorn:  
```
python -m uvicorn src.server:app --host [host] --port [port]
```
Use whatever host/ports are most appropriate for your machine and purposes. For local use use 0.0.0.0 for the host and 5000 for the port.

Deploy the Node.js server using whatever method is most appropriate for your application. Running "npm run dev" while in the "react" directory will deploy the server to localhost:5173, which is useful for local deployments. For public access, refer to a suitable online guide (e.g. https://www.geeksforgeeks.org/node-js/deploying-node-js-applications/).

## Usage
### TODO

## Support
For any questions, please contact Connor Novak (cjn7005@rit.edu) or Mesbahur Rahman (mr6271@rit.edu). 

## Authors and acknowledgment
Created by Connor Novak & Mesbahur Rahman as a project for SWEN-610. Supervised by Dr. Christian Newman, RIT Graduate Program Director, Department of Software Engineering.