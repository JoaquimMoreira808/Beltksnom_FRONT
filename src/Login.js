import React, { useState } from 'react';
import './Login.css';

const availableEmojis = ['😀', '😃', '😄', '😁', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🥳', '🤩', '😏', '😊', '😇'];

function Login({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [nome, setNome] = useState('');
  const [icon, setIcon] = useState('👤');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const endpoint = isRegister ? '/auth/register' : '/auth/login';
    const body = isRegister 
      ? { email, senha, nome, icon }
      : { email, senha };

    fetch(`http://localhost:8000${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          localStorage.setItem('user', JSON.stringify(data.user));
          onLogin(data.user);
        } else {
          setError(data.error || 'Erro ao processar requisição');
        }
      })
      .catch(error => {
        setError('Erro ao conectar com o servidor');
        console.error(error);
      });
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h1>Beltksnom</h1>
        <h2>{isRegister ? 'Criar Conta' : 'Login'}</h2>
        
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <div className="form-group">
                <label>Nome:</label>
                <input 
                  type="text" 
                  value={nome} 
                  onChange={(e) => setNome(e.target.value)} 
                  required 
                />
              </div>
              
              <div className="form-group">
                <label>Ícone:</label>
                <div className="emoji-picker">
                  {availableEmojis.map(emoji => (
                    <span
                      key={emoji}
                      className={`emoji-option ${icon === emoji ? 'selected' : ''}`}
                      onClick={() => setIcon(emoji)}
                    >
                      {emoji}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}
          
          <div className="form-group">
            <label>Email:</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
            />
          </div>
          
          <div className="form-group">
            <label>Senha:</label>
            <input 
              type="password" 
              value={senha} 
              onChange={(e) => setSenha(e.target.value)} 
              required 
            />
          </div>
          
          <button type="submit" className="submit-btn">
            {isRegister ? 'Criar Conta' : 'Entrar'}
          </button>
        </form>
        
        <button className="toggle-btn" onClick={() => setIsRegister(!isRegister)}>
          {isRegister ? 'Já tem conta? Faça login' : 'Não tem conta? Cadastre-se'}
        </button>
      </div>
    </div>
  );
}

export default Login;
