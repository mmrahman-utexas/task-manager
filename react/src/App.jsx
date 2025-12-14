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
import { Alert, Button, Col, Container, Form, FormGroup, Input, Modal, ModalBody, ModalFooter, ModalHeader, Row } from 'reactstrap';
import GroupsPage from './components/GroupsPage';
import StatsPage from './components/StatsPage';
import Dashboard from './components/Dashboard';
import config from './assets/config.json' with { type:"json" };
import ManageTags from './components/ManageTags';

// Address of the API
export const BASE = `http://${config.address.host}:${config.address.port}/`

async function login(event, setter, viewSetter, roleSetter, userSetter) {
  // User input field values
  let username = event.target.elements.username.value.trim();
  let password = event.target.elements.password.value.trim();
  // Request url
  const url = BASE + `users/login?username=${username}&password=${password}`;
  try {
    // The GET request
    let response = await fetch(url, { credentials : 'include' });
    if (!response.ok) {
      let errorData = await response.json();
      throw new Error(`${errorData.detail}`);
    }
    if (response.status === 200) {
      // Clear the fields if successful
      event.target.reset();
      setter("Login successful!");
      userSetter(username);
      
      // Checking for admin status
      let admin_url = BASE + "users/admin"
      let admin_response = await fetch(admin_url, { credentials : 'include' });
      let newRole;
      if (!admin_response.ok) {
        newRole = null
      } else {
        newRole = await admin_response.json()
      }
      roleSetter(newRole.role);
      viewSetter("dashboard");

    } else {
      setter("Invalid username or password.");
      throw new Error("Invalid username or password.");
    }
  } catch (error) {
    console.error(error.message);
    setter(error.message);
  }
}

async function logoff(setter, userSetter, roleSetter) {
  // Request url
  const url = BASE + "users/logoff";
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
    userSetter(null);
    roleSetter(null);
  } catch (error) {
    console.error(error.message);
    setter(error.message);
  }
}

function App() {
  var [accountError, setAccountError] = useState("");
  var [loginError, setLoginError] = useState("");
  var [currentView, setCurrentView] = useState("account");
  var [role, setRole] = useState(null);
  var [selectedTaskId, setSelectedTaskId] = useState(null);
  var [creatingAccount, setCreatingAccount] = useState(false);
  var [user, setUser] = useState(null);

  async function createAccount(event) {
    // Request url
    const url = BASE + "users";
    // User input field values
    let username = event.target.elements.username.value;
    let email    = event.target.elements.email.value;
    let password = event.target.elements.password.value;

    const forbidden_names = ["","login","admin","stats"];
    if (forbidden_names.includes(username)) {
      setAccountError("Please enter a valid username.")
      throw new Error("Please enter a valid username.");
    }
    if (email == "") {
      setAccountError("Email is required.");
      throw new Error("Email is required.");
    }
    if (!email.includes("@") || !email.includes(".")) {
      setAccountError("Please enter a valid email.");
      throw new Error("Please enter a valid email.");
    }
    if (password == "") {
      setAccountError("Please enter a valid password.");
      throw new Error("Please enter a valid password.");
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
      setAccountError("Account creation successful!");
      await login(event,setLoginError, setCurrentView, setRole, setUser);
      setUser(username);
      event.target.reset();
      setCreatingAccount(false);

      // Creates a new task list on account creation
      try {
        const url = BASE + "tasklists"
        const list_response = await fetch(url, {
          credentials : 'include',
          headers : {"Content-Type":"application/json"},
          body : JSON.stringify({
            "name" : "Default List",
            "created_by" : username
          }),
          method : "POST"
        });
        // If tasklist creation is unsuccessful, throw an error but continue with account creation
        if (!list_response.ok) {
          throw new Error(`Response status: ${response.status}, ${response.statusText}`);
        }
      } catch(error) {
        console.error(error.message);
      }
    } catch (error) {
      console.error(error.message);
      setAccountError(error.message);
    }
  }``

  let checkAdmin = async () => {
    try {
      const url = BASE + "users/admin";
      let response = await fetch(url, { credentials : 'include' });
      if (!response.ok) {
        setRole(null);
      } else {
        setRole(await response.json()["role"]);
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
            <NavigationBanner viewSetter={setCurrentView} role={role} onLogoff={() => logoff(setLoginError, setUser, setRole)} user={user}/>
            <TaskManager 
              onNavigateToAddTask={() => setCurrentView("addTask")} 
              onNavigateToTaskDetail={(taskId) => {
                setSelectedTaskId(taskId);
                setCurrentView("taskDetail");
              }}
              onNavigateToCreateList={() => setCurrentView("createList")}
              onNavigateToCreateTag={() => setCurrentView("createTag")}
              onNavigateToManageTags={() => setCurrentView("manageTags")}
              viewSetter={setCurrentView} 
            />
          </>
        );
      
      case "manageTags":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} role={role} onLogoff={() => logoff(setLoginError, setUser, setRole)} user={user}/>
            <ManageTags onNavigateBack={() => setCurrentView("tasks")} />
          </>
        );
      case "addTask":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} role={role} onLogoff={() => logoff(setLoginError, setUser, setRole)} user={user}/>
            <AddTask onNavigateBack={() => setCurrentView("tasks")} user={user} />  {/* Added user prop */}
          </>
        );
      case "createList":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} role={role} onLogoff={() => logoff(setLoginError, setUser, setRole)} user={user}/>
            <CreateTaskList onNavigateBack={() => setCurrentView("tasks")} user={user}/>
          </>
        );
      case "createTag":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} role={role} onLogoff={() => logoff(setLoginError, setUser, setRole)} user={user}/>
            <CreateTag onNavigateBack={() => setCurrentView("tasks")} />
          </>
        );
      case "taskDetail":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} role={role} onLogoff={() => logoff(setLoginError, setUser, setRole)} user={user}/>
            <TaskDetail 
              taskId={selectedTaskId}
              onNavigateBack={() => setCurrentView("tasks")} 
            />
          </>
        );
      case "admin":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} role={role} onLogoff={() => logoff(setLoginError, setUser, setRole)} user={user}/>
            <AdminPage user={user} role={role}/>
          </>
        );

      case "groups":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} role={role} onLogoff={() => logoff(setLoginError, setUser, setRole)} user={user}/>
            <GroupsPage/>
          </>
        );

      case "stats":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} role={role} onLogoff={() => logoff(setLoginError, setUser, setRole)} user={user}/>
            <StatsPage/>
          </>
        );

      case "account":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} role={role} onLogoff={() => logoff(setLoginError, setUser, setRole)} user={user}/>
            <h1>Login</h1>
            <Modal isOpen={creatingAccount}>
              <ModalHeader>Create Account</ModalHeader>
              <ModalBody>
                <Alert id="account error" isOpen={accountError != ""} color={accountError.includes("success") ? "success" : "warning"}>{accountError}</Alert>
                <Form id="createaccount" onSubmit={(e) => {
                  e.preventDefault(); createAccount(e);
                  }}>
                    <FormGroup><Input type="text" name="username" placeholder="Username"></Input></FormGroup>
                    <FormGroup><Input type="text" name="email" placeholder="Email"></Input></FormGroup>
                    <FormGroup><Input type="password" name="password" placeholder="Password"></Input></FormGroup>
                </Form>
              </ModalBody>
              <ModalFooter>
                <Button onClick={() => setCreatingAccount(false)}>Cancel</Button>
                <Button type="submit" form="createaccount" color="success">Create Account</Button>
              </ModalFooter>
            </Modal>
            <Container>
              <Row>
                <Col>
                  <Alert id="login error" isOpen={loginError != ""} color={loginError.includes("success") ? "success" : "warning"}>{loginError}</Alert>
                  <Form onSubmit={(e) => {e.preventDefault(); login(e,setLoginError,setCurrentView,setRole,setUser);}}>
                    <FormGroup><Input type="text" name="username" placeholder="Username"></Input></FormGroup>
                    <FormGroup><Input type="password" name="password" placeholder="Password"></Input></FormGroup>
                    <FormGroup><Button type="submit">Login</Button></FormGroup>
                  </Form>
                </Col>
              </Row>
              <Button onClick={() => setCreatingAccount(true)}>Create Account</Button>
            </Container>
          </>
        );
      case "dashboard":
      default:
        return (<>
            <NavigationBanner viewSetter={setCurrentView} role={role} onLogoff={() => logoff(setLoginError, setUser, setRole)} user={user}/>
            <Dashboard taskSetter={setSelectedTaskId} viewSetter={setCurrentView}/>
        </>);
    }
  }

  return (
    <>
      {renderView()}
    </>
  )
}

export default App
