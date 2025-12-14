import { useEffect, useState } from "react";
import { Button, ButtonGroup, Container, Modal, ModalBody, ModalHeader, Table, Input, Form, FormGroup, Label, ModalFooter, List } from "reactstrap";
import { BASE } from '../App';

export default function GroupsPage() {
    const [groups, setGroups] = useState([]);
    const [selectedGroup, setSelectedGroup] = useState(null);
    // Can be "Checking," "Adding," "Deleting," "Leaving", or "None" (or anything else)
    const [groupAction, setGroupAction] = useState("None");
    const [managerMask, setManagerMask] = useState([]);
    const [creating, setCreating] = useState(false);
    const [lists,setLists] = useState([]);


    async function getGroups() {
        const url = BASE + "groups";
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

    // Repurposed from AddTask.jsx
    async function loadLists() {
        try {
            const response = await fetch(BASE + 'tasklists', {
                credentials: 'include'
            });
            if (!response.ok) {
                throw new Error('Failed to fetch lists');
            }
            
            const listsData = await response.json();
            // Only show unassigned tasklists
            const filteredLists = []
            for (var i = 0; i < listsData.length; i++) {
                if (listsData[i].group_id == null) {
                    filteredLists.push(listsData[i]);
                }
            }
            setLists(filteredLists);
        } catch (error) {
            setMessage({ text: 'Failed to load task lists: ' + error.message, type: 'error' });
        }
    }

    async function updateManagerMask() {
        const newManagerMask = new Array(groups.length).fill(false);
        for (var i = 0; i < groups.length; i++) {
        const url = BASE + `groups/${groups[i]["id"]}`;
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

    async function createGroup(event) {
        const name = event.target.elements.name.value.trim();
        var members = event.target.elements.members.value;
        members = members.split(",");
        members = members.map((str) => str.trim());
        members = members.filter((str) => str !== '');
        const lists = [];
        try {
            const allLists = event.target.elements.lists;
            for (var i = 0; i < allLists.length; i++) {
                if (allLists[i].selected) {
                    lists.push(allLists[i].id);
                }
            }
        } catch {} // If there are no lists then the above code will throw an error

        try {
            const create_url = BASE + "groups"
            let create_response = await fetch(create_url, {credentials : 'include', method : 'POST', headers : {"Content-Type" : "application/json"},
                body : JSON.stringify({ 
                    "name" : name,
                    "members" : members
                })});
            let new_group = await create_response.json();
            if (!create_response.ok) {
                throw new Error(`Response status: ${create_response.status}`);
            }

            if (lists.length != 0) {
                const list_url = BASE + `groups/${new_group["id"]}`;
                let list_response = await fetch(list_url, { credentials : 'include', method : 'PUT', headers : { "Content-Type" : "application/json"}, 
                    body : JSON.stringify({
                        "list" : lists
                    }
                )});
                if (!list_response.ok) {
                    throw new Error(`Response status: ${create_response.status}`);
                }
            }

            getGroups();
            loadLists();

        } catch (error) {
                console.error(error.message);
        }
    }

    async function deleteGroup(group) {
        try {
            const url = BASE + `groups/${group.id}`;
            let response = await fetch(url, {
                method : "DELETE",
                credentials : 'include'
            });
            getGroups();
        } catch (error) {
            console.error(error.message);
        }
    }

    async function leaveGroup(group) {
        try {
            const url = BASE + `groups/leave/${group.id}`;
            let response = await fetch(url, {
                method : "DELETE",
                credentials : 'include'
            });
            getGroups();
        } catch (error) {
            console.error(error.message);
        }
    }

    async function addMembers(event) {
        var members = event.target.elements.members.value;
        members = members.split(",");
        members = members.map((str) => str.trim());
        members = members.filter((str) => str !== '');

        try {
            const url = BASE + `groups/${selectedGroup.id}`;
            let response = await fetch(url, {
                method : "POST",
                credentials : 'include',
                body : JSON.stringify({
                    "list" : members
                }),
                headers : {"Content-Type" : "application/json"}
            });
            getGroups();
        } catch (error) {
            console.error(error.message);
        }

    }

    useEffect(() => loadLists,[]);
    useEffect(() => {getGroups();},[]);
    useEffect(() => {updateManagerMask();}, [groups]);

    return (
        <>
            {/* Check members modal */}
            {groupAction == "Checking" && selectedGroup != null && <>
                <Modal isOpen={selectedGroup != null} onClosed={() => {setSelectedGroup(null); setGroupAction("None");}}>
                    <ModalHeader>Group {selectedGroup.name}</ModalHeader>
                    <ModalBody>
                        {(selectedGroup.users.length != 0) && 
                        <List>
                            {selectedGroup.users.map((user) => 
                                <li>{user}</li>
                            )}
                        </List>
                        }
                        {selectedGroup.users.length == 0 && 
                            <p>No users</p>
                        }
                    </ModalBody>
                    <ModalFooter>
                        <Button onClick={() => {setGroupAction("None"); setSelectedGroup(null);}}>Close</Button>
                    </ModalFooter>
                </Modal>
            </>}
            {/* Add members modal */}
            {groupAction == "Adding" && selectedGroup != null && <>
                <Modal isOpen={selectedGroup != null} onClosed={() => {setSelectedGroup(null); setGroupAction("None");}}>
                    <ModalHeader>Group {selectedGroup.name}</ModalHeader>
                    <ModalBody>
                        <Form id="memberform" onSubmit={(e) => {e.preventDefault(); addMembers(e); setGroupAction("None"); setSelectedGroup(null);}}>
                            <FormGroup>
                                <Label for="groupmembers">Members (separated by commas)</Label>
                                <Input type="text" name="members"placeholder="John Doe, Jane Doe, ..."></Input>
                            </FormGroup>
                        </Form>
                    </ModalBody>
                    <ModalFooter>
                        <Button onClick={() => {setGroupAction("None"); setSelectedGroup(null);}}>Cancel</Button>
                        <Button color="success" type="submit" form="memberform">Add Members</Button>
                    </ModalFooter>
                </Modal>
            </>}
            {/* Create group modal */}
            <Modal isOpen={creating}>
                <ModalHeader>Create New Group</ModalHeader>
                <ModalBody>
                    <Form id="groupform" onSubmit={(e) => {e.preventDefault(); createGroup(e); setCreating(false);}}>
                        <FormGroup>
                            <Label for="groupname">Group Name</Label>
                            <Input type="text" name="name" placeholder="Name"></Input>
                        </FormGroup>
                        <FormGroup>
                            <Label for="groupmembers">Members (separated by commas)</Label>
                            <Input type="text" name="members"placeholder="John Doe, Jane Doe, ..."></Input>
                        </FormGroup>
                        <FormGroup>
                            <Label for="grouplists">Add tasklists?</Label>
                            {lists.length == 0 && <p>(No unasigned tasklists)</p>}
                            <Input multiple type="select" name="lists">
                            {lists.length > 0 && lists.map((list) => (
                                <option id={list.id}>{list.name}</option>
                            ))}
                            </Input>
                        </FormGroup>
                    </Form>
                </ModalBody>
                <ModalFooter>
                    <Button onClick={() => setCreating(false)}>Cancel</Button>
                    <Button type="submit" form="groupform" color="success">Create Group</Button>
                </ModalFooter>
            </Modal>
            {/* Delete modal */}
            {groupAction == "Deleting" && selectedGroup != null && <>
                <Modal isOpen={groupAction == "Deleting"} onClosed={() => {setSelectedGroup(null); setGroupAction("None");}}>
                    <ModalHeader>Delete Group {selectedGroup.name}?</ModalHeader>
                    <ModalFooter>
                        <Button onClick={() => {setGroupAction("None"); setSelectedGroup(null);}}>Close</Button>
                        <Button color="danger" onClick={() => {deleteGroup(selectedGroup); setGroupAction("None"); setSelectedGroup(null);}}>Delete</Button>
                    </ModalFooter>
                </Modal>
            </>}
            {/* Leaving modal */}
            {groupAction == "Leaving" && selectedGroup != null && <>
                <Modal isOpen={groupAction == "Leaving"} onClosed={() => {setSelectedGroup(null); setGroupAction("None");}}>
                    <ModalHeader>Leave Group {selectedGroup.name}?</ModalHeader>
                    <ModalFooter>
                        <Button onClick={() => {setGroupAction("None"); setSelectedGroup(null);}}>Close</Button>
                        <Button color="danger" onClick={() => {leaveGroup(selectedGroup); setGroupAction("None"); setSelectedGroup(null);}}>Leave</Button>
                    </ModalFooter>
                </Modal>
            </>}
            <Container>
                <h1>Groups</h1>
                <Button id="refresh" onClick={() => getGroups()}>{"\u27F3"}</Button>
                <Button style={{"float":"right"}} onClick={() => setCreating(true)}>Create Group</Button>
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
                            <td>{group.managers.map((manager,i) => {
                                let result = manager;
                                if (i < group.managers.length-1) {
                                    result += ", " // Adding commas to separate
                                }
                                return result;
                            })}</td>
                            <td>
                                <ButtonGroup>
                                    <Button onClick={() => {setSelectedGroup(group); setGroupAction("Checking")}}>Members</Button>
                                    {(managerMask[i] && 
                                    <>
                                        <Button color="success" onClick={() => {setSelectedGroup(group); setGroupAction("Adding");}}>
                                            Add Member
                                        </Button>
                                        <Button color="danger" onClick={() => {setSelectedGroup(group); setGroupAction("Deleting");}}>Delete</Button>
                                    </>) || <> 
                                        <Button color="danger" onClick={() => {setSelectedGroup(group); setGroupAction("Leaving");}}>Leave</Button>
                                    </>}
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