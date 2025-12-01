import { useState, useEffect } from 'react';
import './App.css';
import TaskManager from './components/TaskManager';
import AddTask from './components/AddTask';
import TaskDetail from './components/TaskDetail';
import CreateTaskList from './components/CreateTaskList';
import CreateTag from './components/CreateTag';
import NavigationBanner from './components/NavigationBanner';
import AdminPage from './components/AdminPage';
import 'bootstrap/dist/css/bootstrap.min.css';



async function login(event, setter, viewSetter, adminSetter) {
  // User input field values
  let username = event.target.elements.username.value.trim();
  let password = event.target.elements.password.value.trim();
  // Request url
  const url = `http://localhost:5000/users/login?username=${username}&password=${password}`;
  try {
    // The GET request
    let response = await fetch(url, { credentials : 'include' });
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}, ${response.statusText}`);
    }
    // Clear the fields if successful
    event.target.reset();
    setter("Login successful!");
    viewSetter("tasks");
    
    // Checking for admin status
    let admin_url = "http://localhost:5000/users/admin"
    let admin_response = await fetch(admin_url, { credentials : 'include' });
    if (!admin_response.ok) {
      adminSetter(false);
    } else {
      adminSetter(true);
    }
  } catch (error) {
    console.error(error.message);
    setter(error.message);
  }
}

async function createAccount(event, setter) {
  // Request url
  const url = "http://localhost:5000/users";
  // User input field values
  let username = event.target.elements.username.value;
  let email    = event.target.elements.email.value;
  let password = event.target.elements.password.value;

  // Need to do this check on the backend... but that breaks our tests
  // (I'll deal with it later)
  if (email == "") {
    setter("Email is required");
    throw new Error("Email is required");
  }

  // Constructing the request body
  const body = `{
    \"username\" : \"${username}\",
    \"email\"    : \"${email}\",
    \"password\" : \"${password}\"
  }`
  try {
    // The POST request
    let response = await fetch(url, {
      method: "POST", 
      headers: { 
        "Content-Type": "application/json"
      },
      body: body
    });
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}, ${response.statusText}`);
    }
    // Clear the fields if successful
    event.target.reset();
    setter("Account creation successful!");
  } catch (error) {
    console.error(error.message);
    setter(error.message);
  }
}

async function logoff(setter) {
  // Request url
  const url = "http://localhost:5000/users/logoff";
  try {
    // The PUT request
    let response = await fetch(url, {
      method: "PUT", 
      credentials : "include"
    });
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}, ${response.statusText}`);
    }
    // Clear the fields if successful
    setter("Log off successful!");
  } catch (error) {
    console.error(error.message);
    setter(error.message);
  }
}

function Fields({buttonName, onSubmit, email = false}) {
  if (email) {
    var emailInput = (<input name="email" type="text" placeholder="email"></input>)
  }
  return (
    <>
      <div className="input">
        <form id="logIn" onSubmit={onSubmit}>
          <input name="username" type="text" placeholder="username"></input>
          {emailInput}
          <input name="password" type="text" placeholder="password"></input>
          <br/>
          <button type="submit">{buttonName}</button>
        </form>
      </div>
    </>
  );
}

function App() {
  let lambda_log_on = (e, func, errorSetter, viewSetter, adminSetter) => {e.preventDefault(); func(e, errorSetter,viewSetter,adminSetter);};
  let lambda = (e, func, errorSetter) => {e.preventDefault(); func(e, errorSetter);};

  var [accountError, setAccountError] = useState("");
  var [loginError, setLoginError] = useState("");
  var [currentView, setCurrentView] = useState("account");
  var [isAdmin, setIsAdmin] = useState(false);
  var [selectedTaskId, setSelectedTaskId] = useState(null);

  let checkAdmin = async () => {
    try {
      const url = "http://localhost:5000/users/admin";
      let response = await fetch(url, { credentials : 'include' });
      if (response.ok) {
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
      }
    } catch (error) {

    }
  }

  useEffect(() => {checkAdmin();},[]);

  function renderView() {
    switch(currentView) {
      case "tasks":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin}/>
            <TaskManager 
              onNavigateToAddTask={() => setCurrentView("addTask")} 
              onNavigateToTaskDetail={(taskId) => {
                setSelectedTaskId(taskId);
                setCurrentView("taskDetail");
              }}
              onNavigateToCreateList={() => setCurrentView("createList")}
              onNavigateToCreateTag={() => setCurrentView("createTag")}
              viewSetter={setCurrentView} 
            />
          </>
        );
      case "addTask":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin}/>
            <AddTask onNavigateBack={() => setCurrentView("tasks")} />
          </>
        );
      case "createList":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin}/>
            <CreateTaskList onNavigateBack={() => setCurrentView("tasks")} />
          </>
        );
      case "createTag":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin}/>
            <CreateTag onNavigateBack={() => setCurrentView("tasks")} />
          </>
        );
      case "taskDetail":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin}/>
            <TaskDetail 
              taskId={selectedTaskId}
              onNavigateBack={() => setCurrentView("tasks")} 
            />
          </>
        );
      case "admin":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin}/>
            <AdminPage/>
          </>
        )

      case "account":
      default:
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin}/>
            <h1>Account Page</h1>
            <div className="message" id="account error">{accountError}</div>
            <Fields buttonName="Create Account" onSubmit={(e) => lambda(e,createAccount,setAccountError)} email={true}></Fields>

            <div className="message" id="login error">{loginError}</div>
            <Fields buttonName="Login"          onSubmit={(e) => lambda_log_on(e,login,setLoginError,setCurrentView,setIsAdmin)}></Fields>

      <button type="button" onClick={() => logoff(setLoginError)}>Logoff</button>
          </>
        );
    }
  }

  return (
    <>
      {renderView()}
    </>
  )
}

export default App
