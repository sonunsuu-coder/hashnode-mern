import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthForm from '../components/auth/AuthForm.jsx';
import useAuth from '../hooks/useAuth.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async ({ email, password }) => {
    await login(email, password);
    navigate(from, { replace: true });
  };

  return (
    <AuthForm
      title="Welcome back"
      subtitle="Log in to write, edit, and manage your posts."
      submitLabel="Log in"
      onSubmit={handleSubmit}
      fields={[
        {
          name: 'email',
          label: 'Email',
          type: 'email',
          placeholder: 'you@example.com',
          autoComplete: 'email',
        },
        {
          name: 'password',
          label: 'Password',
          type: 'password',
          placeholder: 'Your password',
          autoComplete: 'current-password',
        },
      ]}
      footer={
        <span>
          New here? <Link to="/register">Create an account</Link>
        </span>
      }
    />
  );
}
