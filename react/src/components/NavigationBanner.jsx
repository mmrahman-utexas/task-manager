import { useState, useEffect } from 'react';
import { Button, Col, Container, Nav, Navbar, NavbarBrand, NavItem, Row } from 'reactstrap';
import '../styles/TaskManager.css';


export default function NavigationBanner({ isAdmin, viewSetter, onLogoff }) {

    return (
        <>
            <Navbar id="navigation" color="light">
                <NavbarBrand>Task Master</NavbarBrand>
                { isAdmin &&
                <Nav>
                    <Button onClick={() => viewSetter("admin")} color="">
                            Go to Admin Page
                    </Button>
                </Nav>
                }
                <Nav>
                <Button onClick={() => viewSetter("groups")} color="">
                    Go to Groups Page
                </Button>
                </Nav>
                <Nav>
                <Button onClick={() => viewSetter("account")} color="">
                    Go to Account Page
                </Button>
                </Nav>
                <Nav>
                <Button onClick={() => viewSetter("tasks")} color="">
                    Go to Task Page
                </Button>
                </Nav>
                <Nav>
                <Button type="button" onClick={() => {onLogoff(); viewSetter("account");}} color="">
                    Logoff
                </Button>
                </Nav>
            </Navbar>
        </>
    );
}