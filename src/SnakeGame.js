import React, { useState, useEffect, useRef, useCallback } from 'react';

// --- КОНСТАНТЫ ---
const GRID_SIZE = 20; // Размер поля (20x20)
const CELL_SIZE = 20; // Размер одной ячейки в px
const INITIAL_SPEED = 180; // Начальная скорость (меньше = быстрее, в мс)

// --- НАЧАЛЬНОЕ СОСТОЯНИЕ ---
const getInitialState = () => ({
  snake: [
    [10, 10], // Голова змейки [row, col]
    [10, 9],
  ],
  food: [5, 5],
  direction: [0, 1], // [y, x] - Вправо
  isStarted: false,
  isPaused: false,
  isGameOver: false,
  score: 0,
});

// --- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ---

const getRandomFood = (snake) => {
  let newFood;
  let isOverlap;
  do {
    newFood = [
      Math.floor(Math.random() * GRID_SIZE),
      Math.floor(Math.random() * GRID_SIZE),
    ];
    isOverlap = snake.some(segment => segment[0] === newFood[0] && segment[1] === newFood[1]);
  } while (isOverlap);
  return newFood;
};

// --- ОСНОВНОЙ КОМПОНЕНТ ---
const SnakeGame = () => {
  const [gameState, setGameState] = useState(getInitialState);
  const { snake, food, direction, isStarted, isPaused, isGameOver, score } = gameState;
  const directionRef = useRef(direction);
  directionRef.current = direction;

  // Рассчитываем скорость в зависимости от счета (игра становится быстрее)
  const calculateSpeed = useCallback(() => {
    // Скорость уменьшается с ростом счета, но не ниже 50 мс
    const newSpeed = INITIAL_SPEED - (score * 2); 
    return Math.max(newSpeed, 50);
  }, [score]);


  // Обработка столкновений
  const checkCollision = useCallback((head) => {
    // 1. Стены
    if (head[0] < 0 || head[0] >= GRID_SIZE || head[1] < 0 || head[1] >= GRID_SIZE) {
      return true;
    }
    // 2. Тело
    for (let i = 1; i < snake.length; i++) {
      if (head[0] === snake[i][0] && head[1] === snake[i][1]) {
        return true;
      }
    }
    return false;
  }, [snake]);

  // Движение змейки
  const moveSnake = useCallback(() => {
    setGameState(prev => {
      if (prev.isGameOver || !prev.isStarted || prev.isPaused) return prev;

      const newSnake = [...prev.snake];
      const head = newSnake[0];
      const currentDirection = directionRef.current;

      const newHead = [head[0] + currentDirection[0], head[1] + currentDirection[1]];

      if (checkCollision(newHead)) {
        return { ...prev, isGameOver: true };
      }

      newSnake.unshift(newHead);

      const ateFood = newHead[0] === prev.food[0] && newHead[1] === prev.food[1];

      if (ateFood) {
        const newFood = getRandomFood(newSnake);
        return { ...prev, snake: newSnake, food: newFood, score: prev.score + 10 };
      } else {
        newSnake.pop();
        return { ...prev, snake: newSnake };
      }
    });
  }, [checkCollision]);

  // Обработка нажатий клавиш
  const changeDirection = useCallback((event) => {
    const [y, x] = directionRef.current;
    let newDirection = [y, x];
    let keyHandled = true;

    if (event.key === ' ' || event.key === 'p' || event.key === 'P') {
        event.preventDefault(); // Предотвратить скроллинг при нажатии пробела
        setGameState(prev => ({ ...prev, isPaused: !prev.isPaused, isStarted: prev.isStarted || true }));
        return;
    }

    if (isPaused || isGameOver) return; // Игнорировать управление, если пауза/конец

    switch (event.key) {
      case 'ArrowUp':
      case 'w':
        if (y !== 1) newDirection = [-1, 0];
        break;
      case 'ArrowDown':
      case 's':
        if (y !== -1) newDirection = [1, 0];
        break;
      case 'ArrowLeft':
      case 'a':
        if (x !== 1) newDirection = [0, -1];
        break;
      case 'ArrowRight':
      case 'd':
        if (x !== -1) newDirection = [0, 1];
        break;
      default:
        keyHandled = false;
        break;
    }

    if (keyHandled) {
        setGameState(prev => ({ ...prev, direction: newDirection }));
        // Начинаем игру при первом движении
        if (!isStarted) {
            setGameState(prev => ({ ...prev, isStarted: true }));
        }
    }
  }, [isStarted, isPaused, isGameOver]);

  // Запуск/остановка игры (useEffect + setInterval)
  useEffect(() => {
    if (isStarted && !isGameOver && !isPaused) {
      const intervalId = setInterval(moveSnake, calculateSpeed());
      return () => clearInterval(intervalId);
    }
  }, [isStarted, isGameOver, isPaused, moveSnake, calculateSpeed]);

  // Обработка событий клавиатуры
  useEffect(() => {
    document.addEventListener('keydown', changeDirection);
    return () => document.removeEventListener('keydown', changeDirection);
  }, [changeDirection]);

  // Перезапуск игры
  const restartGame = () => {
    const initialState = getInitialState();
    initialState.food = getRandomFood(initialState.snake);
    setGameState(initialState);
  };

  // --- РЕНДЕРИНГ ---

  // Встроенные стили для компактности
  const styles = {
    container: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      fontFamily: 'Arial, sans-serif',
      padding: '20px',
      backgroundColor: '#f4f4f4',
      minHeight: '100vh',
    },
    board: {
      position: 'relative',
      width: GRID_SIZE * CELL_SIZE,
      height: GRID_SIZE * CELL_SIZE,
      border: '8px solid #333',
      backgroundColor: '#c5e1a5',
      boxShadow: '0 4px 15px rgba(0, 0, 0, 0.4)',
    },
    segment: (row, col, isHead) => ({
      position: 'absolute',
      top: row * CELL_SIZE,
      left: col * CELL_SIZE,
      width: CELL_SIZE,
      height: CELL_SIZE,
      backgroundColor: isHead ? '#338833' : '#4caf50',
      border: '1px solid #388e3c',
      boxSizing: 'border-box',
      borderRadius: isHead ? '2px' : '0',
    }),
    food: (row, col) => ({
      position: 'absolute',
      top: row * CELL_SIZE,
      left: col * CELL_SIZE,
      width: CELL_SIZE,
      height: CELL_SIZE,
      backgroundColor: '#f44336',
      borderRadius: '50%',
      boxShadow: '0 0 8px #f44336',
      zIndex: 5,
    }),
    message: {
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      color: 'white',
      textAlign: 'center',
      zIndex: 10,
    },
    button: {
      padding: '10px 20px',
      fontSize: '1em',
      cursor: 'pointer',
      marginTop: '15px',
      backgroundColor: '#4CAF50',
      color: 'white',
      border: 'none',
      borderRadius: '5px',
    }
  };


  return (
    <div style={styles.container}>
      <h1>🐍 React Змейка</h1>
      <div style={{ marginBottom: '15px', fontSize: '1.5em', fontWeight: 'bold' }}>
        Счет: **{score}**
      </div>

      <div style={styles.board}>
        {/* Рендеринг змейки */}
        {snake.map(([row, col], index) => (
          <div
            key={index}
            style={styles.segment(row, col, index === 0)}
          />
        ))}

        {/* Рендеринг еды */}
        <div
          style={styles.food(food[0], food[1])}
        />

        {/* Сообщения о состоянии игры */}
        {(isGameOver || !isStarted || isPaused) && (
          <div style={styles.message}>
            {isGameOver && (
              <>
                <h2>ИГРА ОКОНЧЕНА!</h2>
                <p>Финальный счет: **{score}**</p>
                <button onClick={restartGame} style={styles.button}>Начать заново</button>
              </>
            )}
            {!isStarted && !isGameOver && (
              <>
                <h2>Нажмите стрелки или WASD, чтобы начать</h2>
                <p>Нажмите **Пробел** или **P** для паузы.</p>
              </>
            )}
            {isPaused && !isGameOver && (
              <>
                <h2>ПАУЗА</h2>
                <p>Нажмите **Пробел** или **P**, чтобы продолжить.</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SnakeGame;