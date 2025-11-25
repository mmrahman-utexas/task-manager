import { useState, useEffect } from 'react'
import './App.css'
import TaskManager from './components/TaskManager'
import AddTask from './components/AddTask'

async function getUsers(setter) {
  const url = "http://localhost:5000/users";
  try {
    let response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }

    const result = await response.json();
    console.log(result);
    // Stringifying and sprucing up
    setter(JSON.stringify(result)
      .replace("},","},\n")
      .replace("[","")
      .replace("]",""));
  } catch (error) {
    console.error(error.message);
    setter(error.message);
  }
}

async function login(event, setter, viewSetter) {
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
  let lambda = (e, func, setter, viewSetter) => {e.preventDefault(); func(e, setter,viewSetter);};

  var [accountError, setAccountError] = useState("");
  var [loginError, setLoginError] = useState("");
  var [users, setUsers] = useState("");
  var [currentView, setCurrentView] = useState("account");

  function renderView() {
    switch(currentView) {
      case "tasks":
        return <TaskManager onNavigateToAddTask={() => setCurrentView("addTask")} viewSetter={setCurrentView} />;
      case "addTask":
        return <AddTask onNavigateBack={() => setCurrentView("tasks")} />;
      case "users":
      default:
        return (
          <>
            <h1>Account Page</h1>
            <div className="message" id="account error">{accountError}</div>
            <Fields buttonName="Create Account" onSubmit={(e) => lambda(e,createAccount,setAccountError)} email={true}></Fields>

            <div className="message" id="login error">{loginError}</div>
            <Fields buttonName="Login"          onSubmit={(e) => lambda(e,login,setLoginError,setCurrentView)}></Fields>

      <button type="button" onClick={() => logoff(setLoginError)}>Logoff</button>

            <br/>
            <button id="debug" onClick={() => getUsers(setUsers)}>Fetch users</button>
            <div id="users" className="message">{users}</div>
            
            <br/>
            <button onClick={() => setCurrentView("tasks")} style={{marginTop: '20px'}}>
              Go to Task Manager
            </button>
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
