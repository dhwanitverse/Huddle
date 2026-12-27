import React from "react";
export default function Loader({ children }) {
  return (
    <span className="loading" role="status">
      <i className="spinner" aria-hidden="true" />
      {children}
    </span>
  );
}
