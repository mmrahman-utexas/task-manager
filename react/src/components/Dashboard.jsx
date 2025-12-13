import { useEffect, useState } from "react";
import { Badge, Card, CardBody, CardFooter, CardHeader, Col, Container, Row, Table } from "reactstrap";


export default function Dashboard() {
    const [lists, setLists] = useState([{"id":-1,"created_by":null,"name":"Overdue","group_id":null,"group_name":null}]); // use -1 for overdue tasks
    const [tasks, setTasks] = useState({});
    const [stats, setStats] = useState({
        "member_since" : new Date().toISOString().slice(0,10),
        "member_days" : 0, 
        "tasks_completed" : 0, 
        "lists_owned" : 0, 
        "groups_maintained" : 0, 
        "groups_joined" : 0,
        "incomplete_tasks" : 0,
        "overdue_tasks" : 0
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
            setLists([...lists, ...dat]);
        } else {
            setLists([]);
        }

        var newTasks = {"-1":[]};
        const now = new Date().toISOString();
        for (let list of dat) {
            let id = list["id"];
            response = await fetch(urls[1] + String(id), {credentials : 'include'})
            if (!response.ok) {
                console.error(`Response status: ${response.status}`); // Show the error, but continue
                continue;
            }
            let taskDat = await response.json();
            newTasks[id] = taskDat;
            // pull out overdue tasks
            for (let task of taskDat) {
                if (task.due_date < now) {
                    (newTasks["-1"]).push(task);
                }
            }
        }
        setTasks(newTasks);
        
        response = await fetch(urls[2], {credentials : 'include'});
        if (!response.ok) {
            throw new Error(`Response status: ${response.status}`);
        }
        let statDat = await response.json();
        setStats(statDat["stats"]);
    }

    useEffect(() => {getData();},[]);

    return (<>
        <Container>
            <Row className="g-4">
                <Col>
                    <Card>
                        <CardHeader>
                            You Have
                        </CardHeader>
                        <CardBody>
                            <Badge color={stats.overdue_tasks == 0 ? "success" : (stats.overdue_tasks < 5 ? "warning" : "danger")}><h2 style={{"margin":"0px"}}>{stats.overdue_tasks}</h2></Badge>
                        </CardBody>
                        <CardFooter>
                            Overdue Task{stats["overdue_tasks"] != 1 ? "s" : ""}{stats["overdue_tasks"] == 0 ? "!" : "."}
                        </CardFooter>
                    </Card>
                </Col>
                <Col>
                    <Card>
                        <CardHeader>
                            You Have
                        </CardHeader>
                        <CardBody>
                            <Badge color={stats.incomplete_tasks == 0 ? "success" : (stats.incomplete_tasks < 10 ? "warning" : "danger")}><h2 style={{"margin":"0px"}}>{stats.incomplete_tasks}</h2></Badge>
                        </CardBody>
                        <CardFooter>
                            Tasks To Do{stats.incomplete_tasks == 0 ? "!" : "."}
                        </CardFooter>
                    </Card>
                </Col>
            </Row>
            {lists.map((list) => <>
                <Row>
                    <Col>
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
                                    <th scope="row">{task.id}</th>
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
                    </Col>
                </Row>
            </>)}
        </Container>
    </>);
}