// import React from 'react';
// import { useNavigate } from 'react-router-dom';

// const LogoutButton = () => {
//   const navigate = useNavigate();

//   const handleLogout = () => {
//     // Call your logout API here if needed
//     console.log('Logging out...');
//     // Redirect to login page after logout
//     navigate('/login');
//   };

//   return (
//     <button
//       type="button"
//       onClick={handleLogout}
//       className="btn btn-sm btn-primary"
//       style={{
//         transition: 'background-color 0.3s',
//       }}
//       onMouseOver={(e) => (e.target.style.backgroundColor = 'orange')}
//       onMouseOut={(e) => (e.target.style.backgroundColor = '')}
//     >
//       Logout
//     </button>
//   );
// };

// export default LogoutButton;

import React from 'react';
import { useNavigate } from 'react-router-dom';

const LogoutButton = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    // Clear items from local storage
    localStorage.removeItem('partialSession');
    localStorage.removeItem('token');
    localStorage.removeItem('user_id');
    
    // Log the logout action
    console.log('Logging out...');
    
    // Redirect to login page after logout
    navigate('/login');
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="btn btn-primary btn-sm"
      // style={{
      //   transition: 'background-color 0.3s',
      // }}
      // onMouseOver={(e) => (e.target.style.backgroundColor = 'orange')}
      // onMouseOut={(e) => (e.target.style.backgroundColor = '')}
    >
      Logout
    </button>
  );
};

export default LogoutButton;
