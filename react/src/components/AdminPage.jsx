import { useState } from "react";
import { Container } from "reactstrap";


export default function AdminPage() {
    const [users, setUsers] = useState([]);

    return (
        <>
            <Container className="task-container">
                <h1>Admin</h1>

            </Container>
        </>
    )

}

async function getUsers() {
    const url = "http://localhost:5000/users/";
    try {
        let response = await fetch(url, { credentials : 'include'});
        console.log(response.body);
    } catch (error) {
        console.error(error.message);
    }
}