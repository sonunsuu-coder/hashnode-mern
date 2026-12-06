import { Link, useNavigate } from 'react-router-dom';
import AuthForm from '../components/auth/AuthForm.jsx';
import useAuth from '../hooks/useAuth.js';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async ({ name, email, password }) => {
    await register(name, email, password);
    navigate('/dashboard', { replace: true });
  };

  return (
    <AuthForm
      title="Create your account"
      subtitle="Start publishing technical posts in a couple of minutes."
      submitLabel="Create account"
      onSubmit={handleSubmit}
      fields={[
        {
          name: 'name',
          label: 'Name',
          type: 'text',
          placeholder: 'Ada Lovelace',
          autoComplete: 'name',
        },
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
          placeholder: 'At least 8 characters',
          autoComplete: 'new-password',
          minLength: 8,
          hint: 'Use at least 8 characters.',
        },
      ]}
      footer={
        <span>
          Already have an account? <Link to="/login">Log in</Link>
        </span>
      }
    />
  );
}
