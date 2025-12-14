import { useEffect, useState } from "react";
import { Badge, Button, Card, CardBody, CardFooter, CardHeader, Col, Container, Row, Table } from "reactstrap";
import { BASE } from '../App';


export default function Dashboard({ taskSetter, viewSetter }) {
    const [lists, setLists] = useState([
        {"id":-2,"created_by":null,"name":"Overdue","group_id":null,"group_name":null},
        {"id":-1,"created_by":null,"name":"To Do","group_id":null,"group_name":null}]); 
        // use -2 for overdue tasks and -1 for todo tasks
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
    const [seeMore, setSeeMore] = useState(false);

    async function getData() {
        const base = BASE + "";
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

        var newTasks = {"-2":[],"-1":[]};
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
            // pull out todo and overdue tasks
            for (let task of taskDat) {
                if (task.status != "complete" && task.due_date < now) {
                    (newTasks["-2"]).push(task);
                } else if (task.status != "complete") {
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

    function handleClick(task) {
        taskSetter(task.id);
        viewSetter("taskDetail");
    }

    return (<>
        <h1>Dashboard</h1>
        <Container>
            <Row>
                <Col>
                    <Card>
                        <CardHeader>
                            You Have
                        </CardHeader>
                        <CardBody>
                            <Badge color={stats.overdue_tasks == 0 ? "success" : (stats.overdue_tasks < 5 ? "warning" : "danger")}><h2 style={{"margin":"0px"}}>{stats.overdue_tasks}</h2></Badge>
                        </CardBody>
                        <CardFooter>
                            Overdue Task{stats.overdue_tasks != 1 ? "s" : ""}{stats.overdue_tasks == 0 ? "!" : "."}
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
                {(seeMore || list.id < 0) && 
                <Row className="m-2 mt-3">
                    <Col>
                        <h2>
                            <span style={{"float":"left"}}>{list.name}</span> 
                            {list.group_id != null && <span style={{"float":"right"}}>Group: {list.group_name}</span>}
                        </h2>
                        <Table hover striped className="tasks-table">
                            <thead>
                                <tr>
                                    <th className={list.id == -2 ? "overdue-header" : ""}>ID</th>
                                    <th className={list.id == -2 ? "overdue-header" : ""}>Title</th>
                                    <th className={list.id == -2 ? "overdue-header" : ""}>Task List</th>
                                    <th className={list.id == -2 ? "overdue-header" : ""}>Status</th>
                                    <th className={list.id == -2 ? "overdue-header" : ""}>Priority</th>
                                    <th className={list.id == -2 ? "overdue-header" : ""}>Due Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tasks[list.id] != null &&
                                tasks[list.id].map((task) => <tr className="clickable-row" onClick={() => handleClick(task)}>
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
            }</>)}
            <Button onClick={() => setSeeMore((prev) => !prev)}>See {seeMore ? "Less" : "More"}</Button>
        </Container>
    </>);
}