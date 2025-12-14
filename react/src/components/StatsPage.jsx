import { useEffect, useState } from "react";
import { Card, CardBody, CardFooter, CardHeader, Col, Container, Row } from "reactstrap";
import { BASE } from '../App';



export default function StatsPage() {
    const [stats, setStats] = useState({
        "member_since" : new Date().toISOString().slice(0,10),
        "member_days" : 0, 
        "tasks_completed" : 0, 
        "lists_owned" : 0, 
        "groups_maintained" : 0, 
        "groups_joined" : 0
    });

    async function getStats() {
        const url = BASE + "users/stats";
        const response = await fetch(url, { credentials : 'include' })
        if (!response.ok) {
            throw new Error(`Response Status: ${response.status}`)
        }
        const stats = await response.json();
        setStats(stats["stats"]);
    }

    useEffect(() => {getStats();},[]);
    

    return (
    <>
        <h1>Statistics</h1>
        <Container>
            <Row className="g-4">
                <Col>
                <Card className="h-100">
                    <CardHeader>
                        You've been a Task Master for:
                    </CardHeader>
                    <CardBody>
                        <h1>{stats.member_days} Days</h1>
                    </CardBody>
                    <CardFooter>
                        Since {stats.member_since}
                    </CardFooter>
                </Card>
                </Col>
                <Col>
                <Card className="h-100">
                    <CardHeader>
                        You and your team have completed
                    </CardHeader>
                    <CardBody>
                        <h1>{stats.tasks_completed} Task{stats.tasks_completed != 1 ? "s" : ""}</h1>
                    </CardBody>
                    <CardFooter>
                        {
                            stats.tasks_completed > 100 ? "You\'re a real Task Master!" : (
                                stats.tasks_completed > 50 ? "Wow! Amazing!" : (
                                    stats.tasks_completed > 25 ? "Great job! Keep it up!" : 
                                        "You\'re just getting warmed up!"
                            ))
                        }
                    </CardFooter>
                </Card>
                </Col>
                <Col>
                <Card className="h-100">
                    <CardHeader>
                        You own
                    </CardHeader>
                    <CardBody>
                        <h1>{stats.lists_owned} List{stats.lists_owned != 1 ? "s" : ""}</h1>
                    </CardBody>
                    {stats.lists_owned >= 3 &&  
                        <CardFooter>
                            Way to stay organized!
                        </CardFooter>
                    }   
                </Card>
                </Col>
                <Col>
                <Card className="h-100">
                    <CardHeader>
                        You've joined
                    </CardHeader>
                    <CardBody>
                        <h1>{stats.groups_joined} Group{stats.groups_joined != 1 ? "s" : ""}</h1>
                    </CardBody>
                    {stats.groups_joined >= 3 && 
                    <CardFooter>
                        You're a real team player!
                    </CardFooter>
                    }
                </Card>
                </Col>
                <Col>
                <Card className="h-100">
                    <CardHeader>
                        You manage
                    </CardHeader>
                    <CardBody>
                        <h1>{stats.groups_maintained} Group{stats.groups_maintained != 1 ? "s" : ""}</h1>
                    </CardBody>
                    {stats.groups_maintained > 0 && 
                        <CardFooter>
                            People really rely on you!
                        </CardFooter>
                    }
                </Card>
                </Col>
            </Row>
        </Container>
    </>
    );
}