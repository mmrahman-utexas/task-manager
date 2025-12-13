import { useEffect, useState } from "react";
import { Card, Col, Container, Row, Table } from "reactstrap";


export default function Dashboard() {
    const [lists, setLists] = useState([]);
    const [tasks, setTasks] = useState({});
    const [stats, setStats] = useState({
        "member_since" : new Date().toISOString().slice(0,10),
        "member_days" : 0, 
        "tasks_completed" : 0, 
        "lists_owned" : 0, 
        "groups_maintained" : 0, 
        "groups_joined" : 0
    });

    async function getData() {
        const base = "http://localhost:5000/";
        const urls = [base+"tasklists",base+"tasks/bylist/",base+"users/stats"];
        var response = [null, null, null];

        response = await fetch(urls[0], {credentials : 'include'});
        if (!response.ok) {
            throw new Error(`Response status: ${response.status}`);
        }
        let dat = await response.json();
        if (dat != null) {
            setLists(dat);
        } else {
            setLists([]);
        }

        var newTasks = {};
        for (let list of dat) {
            let id = list["id"];
            response = await fetch(urls[1] + String(id), {credentials : 'include'})
            if (!response.ok) {
                console.error(`Response status: ${response.status}`); // Show the error, but continue
                continue;
            }
            let taskDat = await response.json();newTasks[id] = taskDat;
        }
        setTasks(newTasks);
        console.log(newTasks);
        
        response = await fetch(urls[2], {credentials : 'include'});
        if (!response.ok) {
            throw new Error(`Response status: ${response.status}`);
        }
        let statDat = await response.json();
        if (statDat["stats"].length > 0) {
            setStats(statDat["stats"]);
        }
    }

    useEffect(() => {getData();},[]);

    return (<>
        <Container>
            <Row>
                <Col>
                    <Card>

                    </Card>
                </Col>
            </Row>
            <Row>
                <Col xs="12">
                    {lists.map((list) => <Container>
                        <h2>
                            <span style={{"float":"left"}}>{list.name}</span> 
                            {list.group_id != null && <span style={{"float":"right"}}>Group: {list.group_name}</span>}
                        </h2>
                        <Table>
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Title</th>
                                    <th>Status</th>
                                    <th>Priority</th>
                                    <th>Due By</th>
                                    <th>Assigned To</th>
                                    <th>Created By</th>
                                    <th>Created At</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tasks[list.id] != null && tasks[list.id].map((task) => <tr>
                                    <td>{task.id}</td>
                                    <td>{task.title}</td>
                                    <td>{task.status}</td>
                                    <td>{task.priority}</td>
                                    <td>{task.due_date}</td>
                                    <td>{task.assigned_to}</td>
                                    <td>{task.created_by}</td>
                                    <td>{task.created_at}</td>
                                </tr>)}
                            </tbody>
                        </Table>
                    </Container>)}
                </Col>
            </Row>
        </Container>
    </>);
}