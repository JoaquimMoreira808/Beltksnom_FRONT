import React, { useState, useEffect } from 'react';
import './App.css';
import Login from './Login';
import { Trash2, Lock } from 'lucide-react';
import Xarrow from 'react-xarrows';

const availableEmojis = ['😀', '😃', '😄', '😁', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🥳', '🤩', '😏', '😊', '😇'];

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [userTasks, setUserTasks] = useState({});
  const [selectedTask, setSelectedTask] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileIcon, setProfileIcon] = useState('😀');
  const [taskName, setTaskName] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskDeadline, setTaskDeadline] = useState('');
  const [taskDependency, setTaskDependency] = useState('');
  const [draggedTask, setDraggedTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteZone, setShowDeleteZone] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [closingModal, setClosingModal] = useState(false);
  const [showDependencies, setShowDependencies] = useState(true);
  const [hidingDependencies, setHidingDependencies] = useState(false);
  const [editingTask, setEditingTask] = useState(false);
  const [editTaskName, setEditTaskName] = useState('');
  const [editTaskDescription, setEditTaskDescription] = useState('');
  const [editTaskDeadline, setEditTaskDeadline] = useState('');
  const [editTaskDependency, setEditTaskDependency] = useState('');

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    } else {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadUsers();
    }
  }, [currentUser]);

  const loadUsers = () => {
    fetch('http://localhost:8000/users')
      .then(response => response.json())
      .then(data => {
        setUsers(data);
        const user = data.find(u => u.id === currentUser.id);
        if (user) {
          setProfileName(user.nome);
          setProfileIcon(user.icon || '👤');
        }
        data.forEach(user => {
          fetch(`http://localhost:8000/users/${user.id}/tasks`)
            .then(response => response.json())
            .then(tasks => {
              setUserTasks(prev => ({ ...prev, [user.id]: tasks }));
            })
            .catch(error => console.error(`Error loading tasks for user ${user.id}:`, error));
        });
        setLoading(false);
      })
      .catch(error => {
        console.error('Erro ao carregar usuários:', error);
        setLoading(false);
      });
  };

  const findTaskById = (taskId) => {
    for (const userId in userTasks) {
      const task = userTasks[userId].find(t => t.id === parseInt(taskId));
      if (task) return { task, userId: parseInt(userId) };
    }
    return null;
  };

  const isTaskLocked = (task) => {
    if (!task.id_dependencia) return false;
    const dependency = findTaskById(task.id_dependencia);
    return dependency && !dependency.task.ready;
  };

  const handleLogin = (user) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    setCurrentUser(null);
  };

  const handleSaveProfile = () => {
    fetch(`http://localhost:8000/users/${currentUser.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome: profileName, icon: profileIcon })
    })
      .then(response => response.json())
      .then(() => {
        const updatedUser = { ...currentUser, nome: profileName, icon: profileIcon };
        setCurrentUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        loadUsers();
        closeModal('profile');
      })
      .catch(error => console.error('Erro ao salvar perfil:', error));
  };

  const closeModal = (type) => {
    setClosingModal(true);
    setTimeout(() => {
      if (type === 'profile') setShowProfile(false);
      if (type === 'task') setSelectedTask(null);
      if (type === 'create') setShowCreateTask(false);
      setClosingModal(false);
    }, 300);
  };

  const handleCreateTask = () => {
    fetch('http://localhost:8000/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: taskName,
        descricao: taskDescription,
        deadline: taskDeadline || null,
        user_id: currentUser.id,
        id_dependencia: taskDependency || null
      })
    })
      .then(response => response.json())
      .then(() => {
        setTaskName('');
        setTaskDescription('');
        setTaskDeadline('');
        setTaskDependency('');
        closeModal('create');
        loadUsers();
      })
      .catch(error => console.error('Erro ao criar task:', error));
  };

  const handleUpdateTask = () => {
    fetch(`http://localhost:8000/tasks/${selectedTask.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: editTaskName,
        descricao: editTaskDescription,
        deadline: editTaskDeadline || null,
        id_dependencia: editTaskDependency || null
      })
    })
      .then(() => {
        loadUsers();
        closeModal('task');
      })
      .catch(error => console.error('Erro ao atualizar task:', error));
  };

  const handleDragStart = (e, task, userId) => {
    if (isTaskLocked(task)) {
      e.preventDefault();
      return;
    }
    setDraggedTask({ task, userId });
    setShowDeleteZone(true);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    if (!isDeleting) {
      setDraggedTask(null);
      setIsFadingOut(true);
    }
  };

  const handleDeleteDrop = (e) => {
    e.preventDefault();
    if (!draggedTask || isDeleting) return;

    const taskId = draggedTask.task.id;
    setIsDeleting(true);
    setDraggedTask(null);

    fetch(`http://localhost:8000/tasks/${taskId}`, {
      method: 'DELETE'
    })
      .then(() => {
        loadUsers();
      })
      .catch(error => console.error('Erro ao excluir task:', error));
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, targetTask, targetUserId) => {
    e.preventDefault();
    if (!draggedTask || draggedTask.userId !== targetUserId) return;

    const tasks = [...userTasks[targetUserId]];
    const draggedIndex = tasks.findIndex(t => t.id === draggedTask.task.id);
    const targetIndex = tasks.findIndex(t => t.id === targetTask.id);

    if (draggedIndex === targetIndex) return;

    tasks.splice(draggedIndex, 1);
    tasks.splice(targetIndex, 0, draggedTask.task);

    setUserTasks(prev => ({ ...prev, [targetUserId]: tasks }));
    setDraggedTask(null);

    // Atualiza ordem no backend
    fetch('http://localhost:8000/tasks/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: targetUserId,
        task_ids: tasks.map(t => t.id)
      })
    }).catch(error => console.error('Erro ao reordenar:', error));
  };

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="App">
      <header className="App-header">
        <h1>Beltksnom Tasks</h1>
        <div className="header-controls">
          <label className="switch-label">
            <input 
              type="checkbox" 
              checked={showDependencies} 
              onChange={(e) => {
                if (e.target.checked) {
                  setShowDependencies(true);
                } else {
                  setHidingDependencies(true);
                  setTimeout(() => {
                    setShowDependencies(false);
                    setHidingDependencies(false);
                  }, 500);
                }
              }}
            />
            <span>Dependências</span>
          </label>
        </div>
        <div className="profile-menu">
          <button className="profile-btn" onClick={() => setShowDropdown(!showDropdown)}>
            <span style={{fontSize: '1.5rem'}}>{currentUser.icon || '😀'}</span>
            <span>{currentUser.nome}</span>
          </button>
          {showDropdown && (
            <div className="dropdown">
              <button onClick={() => { setShowProfile(true); setShowDropdown(false); }}>Editar Perfil</button>
              <button onClick={handleLogout}>Sair</button>
            </div>
          )}
        </div>
      </header>
      <main className="timeline-container">
        {loading ? (
          <p>Carregando...</p>
        ) : (
          users.map(user => (
            <div key={user.id} className="user-card">
              <h2>{user.icon || '👤'}</h2>
              <div className="tasks-row">
                {Array.isArray(userTasks[user.id]) && userTasks[user.id].map((task, index) => {
                  const locked = isTaskLocked(task);
                  
                  return (
                    <React.Fragment key={task.id}>
                      <div 
                        id={`task-${task.id}`}
                        className={`task-card ${locked ? 'locked' : ''}`}
                        draggable={user.id === currentUser.id && !locked}
                        onDragStart={(e) => handleDragStart(e, task, user.id)}
                        onDragEnd={handleDragEnd}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, task, user.id)}
                        onClick={() => {
                        setSelectedTask(task);
                        setEditTaskName(task.nome);
                        setEditTaskDescription(task.descricao || '');
                        setEditTaskDeadline(task.deadline ? task.deadline.slice(0, 16) : '');
                        setEditTaskDependency(task.id_dependencia || '');
                        setEditingTask(false);
                      }}
                      >
                        {locked && <Lock className="lock-icon" size={20} />}
                        <h3>{task.nome}</h3>
                      </div>
                      {index < userTasks[user.id].length - 1 && (
                        <span className="task-arrow">→</span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
              {user.id === currentUser.id && (
                <button className="add-task-timeline-btn" onClick={() => setShowCreateTask(true)}>
                  +
                </button>
              )}
            </div>
          ))
        )}
      </main>
      {(showDependencies || hidingDependencies) && users.map(user => 
        Array.isArray(userTasks[user.id]) && userTasks[user.id].map(task => {
          if (task.id_dependencia) {
            return (
              <div
                key={`arrow-${task.id}`}
                style={{
                  animation: hidingDependencies ? 'arrowFadeOut 0.5s ease-out forwards' : 'none'
                }}
              >
                <Xarrow
                  start={`task-${task.id}`}
                  end={`task-${task.id_dependencia}`}
                  color="#888"
                  strokeWidth={3}
                  headSize={8}
                  path="smooth"
                  curveness={1.5}
                  dashness={{ animation: 1 }}
                  animateDrawing={showDependencies && !hidingDependencies ? 0.5 : false}
                />
              </div>
            );
          }
          return null;
        })
      )}
      {showDeleteZone && (
        <div 
          className={`delete-zone ${isDeleting ? 'deleting' : ''} ${isFadingOut ? 'fading-out' : ''}`}
          onDragOver={handleDragOver}
          onDragEnter={(e) => {
            e.currentTarget.classList.add('hover-active');
          }}
          onDragLeave={(e) => {
            e.currentTarget.classList.remove('hover-active');
          }}
          onDrop={handleDeleteDrop}
          onAnimationEnd={(e) => {
            if (e.animationName === 'deleteAnimation' && isDeleting) {
              setShowDeleteZone(false);
              setIsDeleting(false);
            } else if (e.animationName === 'fadeOut' && isFadingOut) {
              setShowDeleteZone(false);
              setIsFadingOut(false);
            }
          }}
        >
          <Trash2 size={40} color="white" />
        </div>
      )}
      {selectedTask && (
        <div className={`modal-overlay ${closingModal ? 'closing' : ''}`} onClick={() => closeModal('task')}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => closeModal('task')}>×</button>
            <h2>{editingTask ? 'Editar Task' : selectedTask.nome}</h2>
            {editingTask ? (
              <>
                <div className="form-group">
                  <label>Nome:</label>
                  <input type="text" value={editTaskName} onChange={(e) => setEditTaskName(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Descrição:</label>
                  <input type="text" value={editTaskDescription} onChange={(e) => setEditTaskDescription(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Deadline:</label>
                  <div style={{position: 'relative'}}>
                    <input 
                      type="datetime-local" 
                      value={editTaskDeadline} 
                      onChange={(e) => setEditTaskDeadline(e.target.value)}
                      style={{color: editTaskDeadline ? '#333' : 'transparent'}}
                    />
                    {!editTaskDeadline && (
                      <span style={{
                        position: 'absolute',
                        left: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#999',
                        pointerEvents: 'none',
                        fontFamily: 'Roboto Mono, monospace'
                      }}>Sem deadline</span>
                    )}
                  </div>
                </div>
                <div className="form-group">
                  <label>Dependência:</label>
                  <select value={editTaskDependency} onChange={(e) => setEditTaskDependency(e.target.value)}>
                    <option value="">Nenhuma</option>
                    {users.map(user => 
                      Array.isArray(userTasks[user.id]) && userTasks[user.id].map(task => (
                        task.id !== selectedTask.id && (
                          <option key={task.id} value={task.id}>
                            {user.nome} - {task.nome}
                          </option>
                        )
                      ))
                    )}
                  </select>
                </div>
                <button className="save-btn" onClick={handleUpdateTask}>Salvar</button>
                <button className="save-btn" style={{marginTop: '10px', backgroundColor: '#ddd'}} onClick={() => setEditingTask(false)}>Cancelar</button>
              </>
            ) : (
              <>
                <p><strong>Descrição:</strong> {selectedTask.descricao || 'Sem descrição'}</p>
                <p><strong>Criada em:</strong> {new Date(selectedTask.data_criacao).toLocaleString('pt-BR')}</p>
                <p><strong>Deadline:</strong> {selectedTask.deadline ? new Date(selectedTask.deadline).toLocaleString('pt-BR') : 'Sem deadline'}</p>
                {selectedTask.id_dependencia && <p><strong>Dependência:</strong> Task #{selectedTask.id_dependencia}</p>}
                <button className="save-btn" style={{marginTop: '20px'}} onClick={() => setEditingTask(true)}>Editar</button>
              </>
            )}
          </div>
        </div>
      )}
      {showProfile && (
        <div className={`modal-overlay ${closingModal ? 'closing' : ''}`} onClick={() => closeModal('profile')}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => closeModal('profile')}>×</button>
            <h2>Editar Perfil</h2>
            <div className="form-group">
              <label>Nome:</label>
              <input type="text" value={profileName} onChange={(e) => setProfileName(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Ícone:</label>
              <div className="emoji-picker">
                {availableEmojis.map(emoji => (
                  <span
                    key={emoji}
                    className={`emoji-option ${profileIcon === emoji ? 'selected' : ''}`}
                    onClick={() => setProfileIcon(emoji)}
                  >
                    {emoji}
                  </span>
                ))}
              </div>
            </div>
            <button className="save-btn" onClick={handleSaveProfile}>Salvar</button>
          </div>
        </div>
      )}
      {showCreateTask && (
        <div className={`modal-overlay ${closingModal ? 'closing' : ''}`} onClick={() => closeModal('create')}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => closeModal('create')}>×</button>
            <h2>Criar Nova Task</h2>
            <div className="form-group">
              <label>Nome:</label>
              <input type="text" value={taskName} onChange={(e) => setTaskName(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Descrição:</label>
              <input type="text" value={taskDescription} onChange={(e) => setTaskDescription(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Deadline:</label>
              <div style={{position: 'relative'}}>
                <input 
                  type="datetime-local" 
                  value={taskDeadline} 
                  onChange={(e) => setTaskDeadline(e.target.value)}
                  style={{color: taskDeadline ? '#333' : 'transparent'}}
                />
                {!taskDeadline && (
                  <span style={{
                    position: 'absolute',
                    left: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#999',
                    pointerEvents: 'none',
                    fontFamily: 'Roboto Mono, monospace'
                  }}>Sem deadline</span>
                )}
              </div>
            </div>
            <div className="form-group">
              <label>Dependência:</label>
              <select value={taskDependency} onChange={(e) => setTaskDependency(e.target.value)}>
                <option value="">Nenhuma</option>
                {users.map(user => 
                  Array.isArray(userTasks[user.id]) && userTasks[user.id].map(task => (
                    <option key={task.id} value={task.id}>
                      {user.nome} - {task.nome}
                    </option>
                  ))
                )}
              </select>
            </div>
            <button className="save-btn" onClick={handleCreateTask}>Criar Task</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
