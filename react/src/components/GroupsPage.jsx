import { useEffect, useState } from "react";
import { Badge, Button, ButtonGroup, Container, Modal, ModalBody, ModalHeader, Table, Input, Form, FormGroup, Label, ModalFooter, List } from "reactstrap";
import { IoIosRefresh } from "react-icons/io";

export default function GroupsPage() {
    const [groups, setGroups] = useState([]);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [managerMask, setManagerMask] = useState([]);


    async function getGroups() {
        const url = "http://localhost:5000/groups";
        try {
            let response = await fetch(url, { credentials : 'include' });
            if (!response.ok) {
                throw new Error(`Response status: ${response.status}`);
            }

            var result = await response.json();
            setGroups(result);
        } catch (error) {
            console.error(error.message);
        }
    }

    async function updateManagerMask() {
        const newManagerMask = new Array(groups.length).fill(false);
        for (var i = 0; i < groups.length; i++) {
        const url = `http://localhost:5000/groups/${groups[i]["id"]}`;
            try {
                let response = await fetch(url, { credentials : 'include' });
                if (!response.ok) {
                    throw new Error(`Response status: ${response.status}`);
                }

                var result = await response.json();
                newManagerMask[i] = result["is_manager"];
            } catch (error) {
                console.error(error.message);
            }
        }
        setManagerMask(newManagerMask);
    }

    useEffect(() => {getGroups();},[]);
    useEffect(() => {updateManagerMask();}, [groups]);
    console.log(groups);

    return (
        <>
        {selectedGroup != null && <>
            <Modal isOpen={selectedGroup != null} onClosed={() => setSelectedGroup(null)}>
                <ModalHeader>Group {selectedGroup.name}</ModalHeader>
                <ModalBody>
                    {(selectedGroup.users.length != 0) && 
                    <List>
                        {selectedGroup.users.map((user) => {
                            return (
                                <li>
                                    {user}
                                </li>
                            );
                        })}
                    </List>
                    }
                    {selectedGroup.users.length == 0 && 
                        <p>No users</p>
                    }
                </ModalBody>
                <ModalFooter>
                    <Button onClick={() => setSelectedGroup(null)}>Close</Button>
                </ModalFooter>
            </Modal>
        </>}
            <Container>
                <h1>Groups</h1>
                <Button id="refresh" onClick={() => getGroups()}><IoIosRefresh /></Button>
                <Table hover striped>
                    <thead>
                        <tr>
                            <th>Group</th>
                            <th>Tasks</th>
                            <th>Manager</th>
                            <th>Members</th>
                        </tr>
                    </thead>
                    <tbody>
                        {groups.map((group,i) =>
                        <tr>
                            <th scope="row">{group.name}</th>
                            <td>{group.complete}/{group.complete+group.incomplete}</td>
                            <td>{group.managers}</td>
                            <td>
                                <ButtonGroup>
                                    <Button onClick={() => setSelectedGroup(group)}>Members</Button>
                                    {managerMask[i] && 
                                        <Button color="success">
                                            Add Member
                                        </Button>
                                    }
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