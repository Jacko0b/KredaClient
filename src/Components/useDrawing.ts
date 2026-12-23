/** Rysowanie i gumka: przenosi ruchy myszy na canvas. Tu jest też tło z kropkami. */
import { useEffect, useRef } from "react";

type ColorObjectType = { r: number, g: number, b: number, a: number };

export function useDrawing(
	pickedTool: string,
	canvasRef: React.RefObject<HTMLCanvasElement | null>,
	ctx: CanvasRenderingContext2D | null,
	color: ColorObjectType,
	thickness: number,
	username: string | null
) {
	const isDrawing = useRef(false);

	useEffect(() => {
		if (!canvasRef.current || !ctx || !username) return;
		const canvas = canvasRef.current;

		const mouseDownHandler = (event: MouseEvent) => {
			if (pickedTool === "Pencil" || pickedTool === "Rubber") {
				isDrawing.current = true;

				ctx.beginPath();
				ctx.moveTo(event.offsetX, event.offsetY);
			}
		};

		const mouseMoveHandler = (event: MouseEvent) => {
			if (!isDrawing.current) return;
			const { offsetX, offsetY } = event;

			if (pickedTool === "Pencil") {
				ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a > 1 ? color.a / 255 : color.a})`;
				ctx.lineWidth = thickness;
				ctx.lineTo(offsetX, offsetY);
				ctx.stroke();
			} else if (pickedTool === "Rubber") {
				ctx.clearRect(offsetX - 17.5, offsetY - 17.5, 35, 35);
			}
		};

		const mouseUpHandler = () => {
			if (isDrawing.current) {
				isDrawing.current = false;
				ctx.closePath();
			}
		};

		canvas.addEventListener("mousedown", mouseDownHandler);
		canvas.addEventListener("mousemove", mouseMoveHandler);
		canvas.addEventListener("mouseup", mouseUpHandler);
		canvas.addEventListener("mouseleave", mouseUpHandler);

		return () => {
			canvas.removeEventListener("mousedown", mouseDownHandler);
			canvas.removeEventListener("mousemove", mouseMoveHandler);
			canvas.removeEventListener("mouseup", mouseUpHandler);
			canvas.removeEventListener("mouseleave", mouseUpHandler);
		};
	}, [ctx, pickedTool, color, thickness, username]);
}

export function drawDottedGrid(ctx: CanvasRenderingContext2D, width: number, height: number) {
	const spacing = 30;
	const dotRadius = 1;
	ctx.fillStyle = '#dcdcdc';

	for (let x = 0; x < width; x += spacing) {
		for (let y = 0; y < height; y += spacing) {
			ctx.beginPath();
			ctx.arc(x, y, dotRadius, 0, 2 * Math.PI);
			ctx.fill();
		}
	}
}
