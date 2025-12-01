import { useState, useEffect } from 'react';
import { Button, Col, Container, Navbar, Row } from 'reactstrap';
import '../styles/TaskManager.css';


export default function NavigationBanner({ isAdmin, viewSetter, onLogoff }) {

    return (
        <>
            <Navbar id="navigation">
                { isAdmin &&
                <>
                    <Button onClick={() => viewSetter("admin")}>
                        Go to Admin Page
                    </Button>
                    <Button onClick={() => viewSetter("groups")}>
                        Go to Groups Page
                    </Button>
                </>
                }
                <Button onClick={() => viewSetter("account")}>
                    Go to Account Page
                </Button>
                <Button onClick={() => viewSetter("tasks")}>
                    Go to Task Page
                </Button>
                <Button type="button" onClick={() => {onLogoff(); viewSetter("account");}}>
                    Logoff
                </Button>
            </Navbar>
        </>
    );
}