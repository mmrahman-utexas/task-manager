import { useEffect, useState } from "react";
import { Badge, Button, ButtonGroup, Container, Modal, ModalBody, ModalHeader, Table, Input, Form, FormGroup, Label, ModalFooter, Alert } from "reactstrap";
import { BASE } from '../App';

var DEFAULT_SUSPEND_DATE = new Date()
DEFAULT_SUSPEND_DATE.setDate((new Date()).getDate() + 7);
DEFAULT_SUSPEND_DATE = DEFAULT_SUSPEND_DATE.toISOString().substring(0,10);

export default function AdminPage({ user, role }) {
    const [users, setUsers] = useState([]);
    // Can be "Susupending", "Banning", "Promoting", "Admin", or "None" (or anything else)
    const [adminAction, setAdminAction] = useState("None");
    const [selectedUser, setSelectedUser] = useState(null);
    const [suspendDate, setSuspendDate] = useState(DEFAULT_SUSPEND_DATE);
    const [adminError, setAdminError] = useState("");

    async function handleSuspend() {
        const url = BASE + `users/suspend/${selectedUser.username}?until=${suspendDate}&unsuspend=${selectedUser.suspended}`
        await fetch(url, {method : "PUT", credentials : "include"})
        await getUsers();
        setSuspendDate(DEFAULT_SUSPEND_DATE); // Just so the default value gets reset
    }

    async function handleBan() {
        const url = BASE + `users/ban/${selectedUser.username}?unban=${selectedUser.banned}`
        await fetch(url, {method : "PUT", credentials : "include"})
        await getUsers();
    }

    async function handlePromote() {
        const url = BASE + `users/promote/${selectedUser.username}`;
        const newRole = selectedUser.role == 'user' ? 'moderator' : 'user';

        try {
            const response = await fetch(url, {
                credentials : 'include',
                body : JSON.stringify({"role" : newRole}),
                headers : { "Content-Type" : "application/json"},
                method : 'PUT'
            });
            if (!response.ok) {
                throw new Error(`Response status: ${response.status}`);
            }
            getUsers();
        } catch (error) {
            console.error(error.message);
        }
    }

    async function handleNewAdmin(event, onSuccess) {
        console.log(event);
        const username = event.target.elements.username.value.trim();
        const password = event.target.elements.password.value.trim();
        const url = BASE + `users/promote/${username}`;
        const newRole = 'admin';

        try {
            // Verify password
            const loginUrl = BASE + `users/login?username=${user}&password=${password}`
            const loginResponse = await fetch(loginUrl);
            if (!loginResponse.ok) {
                throw new Error("Incorrect password.");
            }

            const response = await fetch(url, {
                credentials : 'include',
                body : JSON.stringify({"role" : newRole}),
                headers : {"Content-Type" : "application/json"},
                method : 'PUT'
            });
            if (!response.ok) {
                let errorData = await response.json();
                throw new Error(`${errorData.detail}`);
            }
            getUsers();
            onSuccess();
            setAdminError("");
        } catch (error) {
            setAdminError(error.message);
            console.error(error.message);
        }
    }

    async function getUsers() {
        const url = BASE + "users";
        try {
            let response = await fetch(url, { credentials : 'include' });
            if (!response.ok) {
            throw new Error(`Response status: ${response.status}`);
            }

            var result = await response.json();
            setUsers(result);
        } catch (error) {
            console.error(error.message);
        }
    }

    useEffect(() => {getUsers();},[]);

    return (
        <>
            {/* Suspending Modal */}
            <Modal isOpen={adminAction == "Suspending"}>
                <ModalHeader>{selectedUser != null && selectedUser.suspended ? "Uns" : "S"}uspend User {selectedUser != null ? selectedUser.username : "NULL"}?</ModalHeader>
                {selectedUser != null && !selectedUser.suspended && ( 
                <ModalBody>
                    <Form id="suspendform">
                        <FormGroup>
                            <Label for="suspenddate">Suspend until</Label>
                            <Input type="date" onInput={(e) => setSuspendDate(e.target.value)} id ="suspenddate" defaultValue={DEFAULT_SUSPEND_DATE}></Input>
                        </FormGroup>
                    </Form>
                </ModalBody>
                )}
                <ModalFooter>
                    <Button type="submit" form="suspendform" onClick={(e) => {e.preventDefault(); setAdminAction("None");}}>Cancel</Button>
                    <Button type="submit" form="suspendform" onClick={(e) => {e.preventDefault(); handleSuspend(); setAdminAction("None");}}>{selectedUser != null && selectedUser.suspended ? "Unsuspend" : "Suspend"}</Button>
                </ModalFooter>
            </Modal>
            
            {/* Banning Modal */}
            <Modal isOpen={adminAction == "Banning"}>
                <ModalHeader>{selectedUser != null && selectedUser.banned ? "Unb" : "B"}an User {selectedUser != null ? selectedUser.username : "NULL"}?</ModalHeader>
                <ModalFooter>
                    <Button type="submit" onClick={(e) => {e.preventDefault(); setAdminAction("None");}}>Cancel</Button>
                    <Button type="submit" onClick={(e) => {e.preventDefault(); handleBan(); setAdminAction("None");}}>{selectedUser != null && selectedUser.banned ? "Unban" : "Ban"}</Button>
                </ModalFooter>
            </Modal>
            
            {/* Promoting Modal */}
            {selectedUser != null && 
            <Modal isOpen={adminAction == "Promoting"}>
                <ModalHeader>{selectedUser.role == 'user' ? "Pro" : "De"}mote {selectedUser.username}?</ModalHeader>
                <ModalFooter>
                    <Button type="submit" onClick={(e) => {e.preventDefault(); setAdminAction("None");}}>Cancel</Button>
                    <Button color={selectedUser.role == 'user' ? "success" : "warning"}type="submit" onClick={(e) => {e.preventDefault(); handlePromote(); setAdminAction("None");}}>{selectedUser.role == 'user' ? "Promote" : "Demote"}</Button>
                </ModalFooter>
            </Modal>}
            
            {/* Promoting to Admin Modal */}
            <Modal isOpen={adminAction == "Admin"}>
                <ModalHeader>Promote a user to Admin?</ModalHeader>
                <ModalBody>
                <Alert color="danger"><h4>This action cannot be undone.</h4></Alert>
                <Alert id="account error" isOpen={adminError != ""} color="warning">{adminError}</Alert>

                <Form id="adminform" onSubmit={(e) => {e.preventDefault(); handleNewAdmin(e, () => setAdminAction("None"));}}>
                    <FormGroup>
                        <Label for="username">User to Promote</Label>
                        <Input type="text" onInput={(e) => setSuspendDate(e.target.value)} id ="username" name="username" placeholder="username"></Input>
                        <Label for="password">Enter your password:</Label>
                        <Input type="password" onInput={(e) => setSuspendDate(e.target.value)} id ="password" name="password" placeholder="password"></Input>
                    </FormGroup>
                </Form>
                </ModalBody>
                <ModalFooter>
                    <Button type="submit" onClick={(e) => {e.preventDefault(); setAdminAction("None");}}>Cancel</Button>
                    <Button color="success" type="submit" form="adminform">Promote to Admin</Button>
                </ModalFooter>
            </Modal>
            <Container>
                <h1>Admin</h1>
                <Button id="refresh" onClick={() => getUsers()}>{"\u27F3"}</Button>
                <Button style={{"float":"right"}} onClick={() => setAdminAction("Admin")} color="success">Promote Admin</Button>
                <Table hover striped>
                    <thead>
                        <tr>
                            <th>Username</th>
                            <th>Email</th>
                            <th>Member Since</th>
                            <th>Role</th>
                            <th>Suspended?</th>
                            <th>Suspended Until</th>
                            <th>Banned?</th>
                            {role === 'admin' && <th>Admin</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) =>
                        <tr>
                            <th scope="row">{user.username}</th>
                            <td>{user.email}</td>
                            <td>{user.created_at}</td>
                            <td>{user.role}</td>
                            <td><Badge color={user.suspended ? "warning" : "secondary"}>{(user.suspended ? "Yes" : "No")}</Badge></td>
                            <td>{user.suspend_expire ? user.suspend_expire : "–––"}</td>
                            <td><Badge color={user.banned ? "danger" : "secondary"}>{user.banned ? "Yes" : "No"}</Badge></td>
                            {role === 'admin' && <td>
                                <ButtonGroup>
                                    {user.role != 'admin' && 
                                    <>
                                        <Button color="success" onClick={() => {
                                            setAdminAction("Promoting"); setSelectedUser(user)}}>
                                                {user.role == 'user' ? "Pro" : "De"}mote
                                        </Button>
                                    <Button color="warning" onClick={() => {
                                        setAdminAction("Suspending"); setSelectedUser(user)}}>
                                            {user.suspended ? "Unsuspend" : "Suspend"}
                                    </Button>
                                    <Button color="danger" onClick={() => {
                                        setAdminAction("Banning"); setSelectedUser(user)}}>
                                            Ban
                                    </Button>
                                    </>
                                }
                                </ButtonGroup>
                            </td>}
                        </tr>
                        )}
                    </tbody>
                </Table>
            </Container>
        </>
    )

}