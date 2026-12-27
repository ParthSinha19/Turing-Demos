import React from 'react';
import logo from './assets/turing-education-logo.svg';

/** The company's copyright label, shown on every screen. To rebrand, swap the logo or wording here. */
export default function Signature({ className = '' }) {
  return <div className={`turing-signature ${className}`}>
    <img src={logo} alt=""/>
    <span>© {new Date().getFullYear()} Turing Education</span>
  </div>;
}
