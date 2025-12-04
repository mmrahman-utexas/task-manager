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
import { Alert, Button, Col, Container, Form, FormGroup, Input, Label, Modal, ModalBody, ModalHeader, Row } from 'reactstrap';
import GroupsPage from './components/GroupsPage';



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
    console.log(response.status);
    if (response.status != 401) {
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

    } else {
      setter("Invalid username or password.");
      throw new Error("Invalid username or password.");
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

  const forbidden_names = ["","login","admin"];
  if (forbidden_names.includes(username)) {
    setter("Please enter a valid username.")
    throw new Error("Please enter a valid username.");
  }
  if (email == "") {
    setter("Email is required.");
    throw new Error("Email is required.");
  }
  if (password == "") {
    setter("Please enter a valid password.");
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
    var emailInput = (<Input name="email" type="text" placeholder="email"></Input>)
  }
  return (
    <>
      <Container className="input">
        <Form id="logIn" onSubmit={onSubmit}>
          <Input name="username" type="text" placeholder="username"></Input>
          {emailInput}
          <Input name="password" type="text" placeholder="password"></Input>
          <Button type="submit">{buttonName}</Button>
        </Form>
      </Container>
    </>
  );
}

function App() {
  let lambda = (e, func, errorSetter) => {e.preventDefault(); func(e, errorSetter);};

  var [accountError, setAccountError] = useState("");
  var [loginError, setLoginError] = useState("");
  var [currentView, setCurrentView] = useState("account");
  var [isAdmin, setIsAdmin] = useState(false);
  var [selectedTaskId, setSelectedTaskId] = useState(null);
  var [creatingAccount, setCreatingAccount] = useState(false);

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
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin} onLogoff={() => logoff(setLoginError)}/>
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
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin} onLogoff={() => logoff(setLoginError)}/>
            <AddTask onNavigateBack={() => setCurrentView("tasks")} />
          </>
        );
      case "createList":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin} onLogoff={() => logoff(setLoginError)}/>
            <CreateTaskList onNavigateBack={() => setCurrentView("tasks")} />
          </>
        );
      case "createTag":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin} onLogoff={() => logoff(setLoginError)}/>
            <CreateTag onNavigateBack={() => setCurrentView("tasks")} />
          </>
        );
      case "taskDetail":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin} onLogoff={() => logoff(setLoginError)}/>
            <TaskDetail 
              taskId={selectedTaskId}
              onNavigateBack={() => setCurrentView("tasks")} 
            />
          </>
        );
      case "admin":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin} onLogoff={() => logoff(setLoginError)}/>
            <AdminPage/>
          </>
        );

      case "groups":
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin} onLogoff={() => logoff(setLoginError)}/>
            <GroupsPage/>
          </>
        );

      case "account":
      default:
        return (
          <>
            <NavigationBanner viewSetter={setCurrentView} isAdmin={isAdmin} onLogoff={() => logoff(setLoginError)}/>
            <h1>Login</h1>
            <Container>
              <Row>
                <Col xs={{size:6,offset:3}}>
                  <Modal isOpen={creatingAccount}>
                    <ModalHeader>Create Account</ModalHeader>
                    <ModalBody>
                      <Alert id="account error" isOpen={accountError != ""} color={accountError.includes("success") ? "success" : "warning"}>{accountError}</Alert>
                      <Fields buttonName="Create Account" onSubmit={(e) => {lambda(e,createAccount,setAccountError); setCreatingAccount(false);}} email={true}></Fields>
                    </ModalBody>
                  </Modal>

                  <Alert id="login error" isOpen={loginError != ""} color={loginError.includes("success") ? "success" : "warning"}>{loginError}</Alert>
                  <Form onSubmit={(e) => {e.preventDefault(); login(e,setLoginError,setCurrentView,setIsAdmin); setCurrentView("tasks");}}>
                    <FormGroup><Input type="text" name="username" placeholder="Username"></Input></FormGroup>
                    <FormGroup><Input type="text" name="password" placeholder="Password"></Input></FormGroup>
                    <FormGroup><Button type="submit">Login</Button></FormGroup>
                  </Form>
                </Col>
              </Row>
              <Row>
                <Col xs={{size:6,offset:3}}>
                  <Button onClick={() => setCreatingAccount(true)}>Create Account</Button>
                </Col>
              </Row>
            </Container>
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
