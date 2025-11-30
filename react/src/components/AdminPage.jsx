import { useEffect, useState } from "react";
import { Badge, Button, ButtonGroup, Container, Table } from "reactstrap";
import { IoIosRefresh } from "react-icons/io";



export default function AdminPage({ onSuspend }) {
    const [users, setUsers] = useState([]);

    async function handleSuspend(user) {
        
    }

    async function handleBan(user) {

    }

    async function handlePromote(user) {

    }


    async function getUsers() {
        const url = "http://localhost:5000/users";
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
            <Container>
                <h1>Admin</h1>
                <Button id="refresh" onClick={() => getUsers()}><IoIosRefresh /></Button>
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
                            <th>Admin</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) =>
                        <tr>
                            <th scope="row">{user.username}</th>
                            <td>{user.email}</td>
                            <td>{user.created_at}</td>
                            <td>{user.role}</td>
                            <td><Badge>{(user.suspended ? "Yes" : "No")}</Badge></td>
                            <td>{user.suspend_expire ? user.suspend_expire : "–––"}</td>
                            <td><Badge>{user.banned ? "Yes" : "No"}</Badge></td>
                            <td>
                                <ButtonGroup>
                                    <Button onClick={() => handleSuspend(user)}>{user.suspended ? "Unsuspend" : "Suspend"}</Button>
                                    <Button onClick={() => handleBan(user)}>Ban</Button>
                                    <Button onClick={() => handlePromote(user)}>Promote</Button>
                                </ButtonGroup>
                            </td>
                        </tr>
                        )}
                    </tbody>
                </Table>
            </Container>
        </>
    )

}