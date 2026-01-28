'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

// テトリミノの形状定義
const TETROMINOS = {
  I: {
    shape: [[1, 1, 1, 1]],
    color: '#00f0f0', // シアン
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
    ],
    color: '#0000f0', // 青
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
    ],
    color: '#f0a000', // オレンジ
  },
  O: {
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: '#f0f000', // 黄色
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
    ],
    color: '#00f000', // 緑
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
    ],
    color: '#a000f0', // 紫
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
    ],
    color: '#f00000', // 赤
  },
};

const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const CELL_SIZE = 30;

type TetrominoType = keyof typeof TETROMINOS;
type Board = (string | null)[][];

interface Position {
  x: number;
  y: number;
}

interface Piece {
  shape: number[][];
  color: string;
  position: Position;
}

export default function TetrisPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nextCanvasRef = useRef<HTMLCanvasElement>(null);
  const [board, setBoard] = useState<Board>(() =>
    Array(BOARD_HEIGHT)
      .fill(null)
      .map(() => Array(BOARD_WIDTH).fill(null))
  );
  const [currentPiece, setCurrentPiece] = useState<Piece | null>(null);
  const [nextPiece, setNextPiece] = useState<Piece | null>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  // ランダムなテトリミノを生成
  const createPiece = useCallback((): Piece => {
    const types = Object.keys(TETROMINOS) as TetrominoType[];
    const type = types[Math.floor(Math.random() * types.length)];
    const tetromino = TETROMINOS[type];
    return {
      shape: tetromino.shape,
      color: tetromino.color,
      position: { x: Math.floor(BOARD_WIDTH / 2) - Math.floor(tetromino.shape[0].length / 2), y: 0 },
    };
  }, []);

  // ピースを90度回転
  const rotatePiece = useCallback((piece: Piece): Piece => {
    const newShape = piece.shape[0].map((_, i) =>
      piece.shape.map((row) => row[i]).reverse()
    );
    return { ...piece, shape: newShape };
  }, []);

  // 衝突判定
  const checkCollision = useCallback(
    (piece: Piece, board: Board, offset: Position = { x: 0, y: 0 }): boolean => {
      for (let y = 0; y < piece.shape.length; y++) {
        for (let x = 0; x < piece.shape[y].length; x++) {
          if (piece.shape[y][x]) {
            const newX = piece.position.x + x + offset.x;
            const newY = piece.position.y + y + offset.y;

            if (
              newX < 0 ||
              newX >= BOARD_WIDTH ||
              newY >= BOARD_HEIGHT ||
              (newY >= 0 && board[newY][newX] !== null)
            ) {
              return true;
            }
          }
        }
      }
      return false;
    },
    []
  );

  // ピースをボードに固定
  const mergePiece = useCallback((piece: Piece, board: Board): Board => {
    const newBoard = board.map((row) => [...row]);
    piece.shape.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (cell) {
          const boardY = piece.position.y + y;
          const boardX = piece.position.x + x;
          if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
            newBoard[boardY][boardX] = piece.color;
          }
        }
      });
    });
    return newBoard;
  }, []);

  // ラインをクリア
  const clearLines = useCallback((board: Board): { newBoard: Board; linesCleared: number } => {
    let linesCleared = 0;
    const newBoard = board.filter((row) => {
      if (row.every((cell) => cell !== null)) {
        linesCleared++;
        return false;
      }
      return true;
    });

    while (newBoard.length < BOARD_HEIGHT) {
      newBoard.unshift(Array(BOARD_WIDTH).fill(null));
    }

    return { newBoard, linesCleared };
  }, []);

  // ピースを移動
  const movePiece = useCallback(
    (direction: 'left' | 'right' | 'down') => {
      if (!currentPiece || gameOver || isPaused) return;

      const offset = {
        left: { x: -1, y: 0 },
        right: { x: 1, y: 0 },
        down: { x: 0, y: 1 },
      }[direction];

      if (!checkCollision(currentPiece, board, offset)) {
        setCurrentPiece({
          ...currentPiece,
          position: {
            x: currentPiece.position.x + offset.x,
            y: currentPiece.position.y + offset.y,
          },
        });
      } else if (direction === 'down') {
        // ピースを固定
        const newBoard = mergePiece(currentPiece, board);
        const { newBoard: clearedBoard, linesCleared } = clearLines(newBoard);
        setBoard(clearedBoard);
        setScore((prev) => prev + linesCleared * 100);

        // 次のピースを生成
        if (nextPiece) {
          if (checkCollision(nextPiece, clearedBoard)) {
            setGameOver(true);
          } else {
            setCurrentPiece(nextPiece);
            setNextPiece(createPiece());
          }
        }
      }
    },
    [currentPiece, board, gameOver, isPaused, checkCollision, mergePiece, clearLines, nextPiece, createPiece]
  );

  // ピースを回転
  const rotate = useCallback(() => {
    if (!currentPiece || gameOver || isPaused) return;

    const rotated = rotatePiece(currentPiece);
    if (!checkCollision(rotated, board)) {
      setCurrentPiece(rotated);
    }
  }, [currentPiece, board, gameOver, isPaused, rotatePiece, checkCollision]);

  // ハードドロップ
  const hardDrop = useCallback(() => {
    if (!currentPiece || gameOver || isPaused) return;

    let newPiece = { ...currentPiece };
    while (!checkCollision(newPiece, board, { x: 0, y: 1 })) {
      newPiece = {
        ...newPiece,
        position: { ...newPiece.position, y: newPiece.position.y + 1 },
      };
    }

    const newBoard = mergePiece(newPiece, board);
    const { newBoard: clearedBoard, linesCleared } = clearLines(newBoard);
    setBoard(clearedBoard);
    setScore((prev) => prev + linesCleared * 100);

    if (nextPiece) {
      if (checkCollision(nextPiece, clearedBoard)) {
        setGameOver(true);
      } else {
        setCurrentPiece(nextPiece);
        setNextPiece(createPiece());
      }
    }
  }, [currentPiece, board, gameOver, isPaused, checkCollision, mergePiece, clearLines, nextPiece, createPiece]);

  // キーボード操作
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (gameOver) return;

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          movePiece('left');
          break;
        case 'ArrowRight':
          e.preventDefault();
          movePiece('right');
          break;
        case 'ArrowDown':
          e.preventDefault();
          movePiece('down');
          break;
        case 'ArrowUp':
          e.preventDefault();
          rotate();
          break;
        case ' ':
          e.preventDefault();
          hardDrop();
          break;
        case 'p':
        case 'P':
          setIsPaused((prev) => !prev);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [movePiece, rotate, hardDrop, gameOver]);

  // ゲームループ
  useEffect(() => {
    if (gameOver || isPaused) {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
        gameLoopRef.current = null;
      }
      return;
    }

    gameLoopRef.current = setInterval(() => {
      movePiece('down');
    }, 1000);

    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
      }
    };
  }, [movePiece, gameOver, isPaused]);

  // ゲーム初期化
  useEffect(() => {
    setCurrentPiece(createPiece());
    setNextPiece(createPiece());
  }, [createPiece]);

  // ゲームリセット
  const resetGame = useCallback(() => {
    setBoard(
      Array(BOARD_HEIGHT)
        .fill(null)
        .map(() => Array(BOARD_WIDTH).fill(null))
    );
    setCurrentPiece(createPiece());
    setNextPiece(createPiece());
    setScore(0);
    setGameOver(false);
    setIsPaused(false);
  }, [createPiece]);

  // メインキャンバスの描画
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // ボードをクリア
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // グリッド線を描画
    ctx.strokeStyle = '#2a2a2a';
    ctx.lineWidth = 1;
    for (let y = 0; y <= BOARD_HEIGHT; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL_SIZE);
      ctx.lineTo(BOARD_WIDTH * CELL_SIZE, y * CELL_SIZE);
      ctx.stroke();
    }
    for (let x = 0; x <= BOARD_WIDTH; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL_SIZE, 0);
      ctx.lineTo(x * CELL_SIZE, BOARD_HEIGHT * CELL_SIZE);
      ctx.stroke();
    }

    // ボード上の固定されたブロックを描画
    board.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (cell) {
          ctx.fillStyle = cell;
          ctx.fillRect(x * CELL_SIZE + 1, y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);

          // ブロックにハイライトを追加
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x * CELL_SIZE + 2, y * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
        }
      });
    });

    // 現在のピースを描画
    if (currentPiece) {
      currentPiece.shape.forEach((row, y) => {
        row.forEach((cell, x) => {
          if (cell) {
            const boardX = currentPiece.position.x + x;
            const boardY = currentPiece.position.y + y;
            if (boardY >= 0) {
              ctx.fillStyle = currentPiece.color;
              ctx.fillRect(
                boardX * CELL_SIZE + 1,
                boardY * CELL_SIZE + 1,
                CELL_SIZE - 2,
                CELL_SIZE - 2
              );

              // ブロックにハイライトを追加
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
              ctx.lineWidth = 2;
              ctx.strokeRect(
                boardX * CELL_SIZE + 2,
                boardY * CELL_SIZE + 2,
                CELL_SIZE - 4,
                CELL_SIZE - 4
              );
            }
          }
        });
      });
    }
  }, [board, currentPiece]);

  // Nextブロックのキャンバス描画
  useEffect(() => {
    const canvas = nextCanvasRef.current;
    if (!canvas || !nextPiece) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // クリア
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Nextピースを描画
    const offsetX = (4 - nextPiece.shape[0].length) * CELL_SIZE / 2;
    const offsetY = (4 - nextPiece.shape.length) * CELL_SIZE / 2;

    nextPiece.shape.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (cell) {
          ctx.fillStyle = nextPiece.color;
          ctx.fillRect(
            offsetX + x * CELL_SIZE + 1,
            offsetY + y * CELL_SIZE + 1,
            CELL_SIZE - 2,
            CELL_SIZE - 2
          );

          // ブロックにハイライトを追加
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
          ctx.lineWidth = 2;
          ctx.strokeRect(
            offsetX + x * CELL_SIZE + 2,
            offsetY + y * CELL_SIZE + 2,
            CELL_SIZE - 4,
            CELL_SIZE - 4
          );
        }
      });
    });
  }, [nextPiece]);

  return (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
      <div className="flex gap-8 items-start">
        {/* メインゲームエリア */}
        <div className="flex flex-col items-center">
          <h1 className="text-4xl font-bold mb-6 text-cyan-400">TETRIS</h1>
          <div className="relative">
            <canvas
              ref={canvasRef}
              width={BOARD_WIDTH * CELL_SIZE}
              height={BOARD_HEIGHT * CELL_SIZE}
              className="border-4 border-gray-700 rounded-lg shadow-2xl"
            />
            {gameOver && (
              <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center rounded-lg">
                <div className="text-center">
                  <p className="text-3xl font-bold text-red-500 mb-4">GAME OVER</p>
                  <button
                    onClick={resetGame}
                    className="px-6 py-3 bg-cyan-500 hover:bg-cyan-600 rounded-lg font-bold text-lg transition-colors"
                  >
                    再スタート
                  </button>
                </div>
              </div>
            )}
            {isPaused && !gameOver && (
              <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center rounded-lg">
                <p className="text-3xl font-bold text-yellow-400">PAUSED</p>
              </div>
            )}
          </div>
          <div className="mt-4 text-sm text-gray-400 space-y-1">
            <p>← → : 移動</p>
            <p>↓ : ソフトドロップ</p>
            <p>↑ : 回転</p>
            <p>Space : ハードドロップ</p>
            <p>P : ポーズ</p>
          </div>
        </div>

        {/* サイドパネル */}
        <div className="flex flex-col gap-6">
          {/* スコア */}
          <div className="bg-gray-800 p-6 rounded-lg border-2 border-gray-700 shadow-xl">
            <h2 className="text-xl font-bold mb-2 text-gray-300">SCORE</h2>
            <p className="text-3xl font-bold text-cyan-400">{score}</p>
          </div>

          {/* Next */}
          <div className="bg-gray-800 p-6 rounded-lg border-2 border-gray-700 shadow-xl">
            <h2 className="text-xl font-bold mb-4 text-gray-300">NEXT</h2>
            <canvas
              ref={nextCanvasRef}
              width={CELL_SIZE * 4}
              height={CELL_SIZE * 4}
              className="border-2 border-gray-700 rounded"
            />
          </div>

          {/* コントロール */}
          <button
            onClick={resetGame}
            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg font-bold transition-colors"
          >
            リセット
          </button>
        </div>
      </div>
    </div>
  );
}
