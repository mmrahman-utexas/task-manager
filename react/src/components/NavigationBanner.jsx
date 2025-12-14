import { useState, useEffect } from 'react';
import { Button, Col, Container, Nav, Navbar, NavbarBrand, NavItem, Row } from 'reactstrap';
import '../styles/TaskManager.css';


export default function NavigationBanner({ role, viewSetter, onLogoff, user }) {

    return (user != null &&
        <>
            <Navbar id="navigation" color="light" fixed="top">
                <Button onClick={() => viewSetter("dashboard")} color="">
                    <NavbarBrand>TaskMaster</NavbarBrand>
                </Button>
                { (role === 'admin' || role === 'moderator') &&
                <Nav>
                <Button onClick={() => viewSetter("admin")} color="">
                    Admin
                </Button>
                </Nav>}
                <Nav>
                <Button onClick={() => viewSetter("groups")} color="">
                    Groups
                </Button>
                </Nav>
                <Nav>
                <Button onClick={() => viewSetter("tasks")} color="">
                    Tasks
                </Button>
                </Nav>
                <Nav>
                <Button onClick={() => viewSetter("stats")} color="">
                    Stats
                </Button>
                </Nav>
                <Nav>
                <Button type="button" onClick={() => {onLogoff(); viewSetter("account");}} color="">
                    Logoff
                </Button>
                </Nav>
            </Navbar>

            <br/><br/> {/* Helps with the spacing */}
        </>
    );
}