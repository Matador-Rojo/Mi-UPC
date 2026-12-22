import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/** Círculo que se llena de 0 a 1. Son dos medios aros que giran detrás de su mitad: así no hace falta una librería de gráficos. */
export function Aro({
	tam,
	grosor,
	parte,
	color,
	via,
	children,
}: {
	tam: number;
	grosor: number;
	parte: number;
	color: string;
	via: string;
	children?: ReactNode;
}) {
	const giro = Math.min(1, Math.max(0, parte)) * 360;
	const medio = tam / 2;
	const mitad = (lado: 'derecha' | 'izquierda') => {
		const derecha = lado === 'derecha';
		const grados = derecha ? Math.min(giro, 180) : Math.max(giro - 180, 0);
		return (
			<View style={[s.mitad, { width: medio, height: tam, left: derecha ? medio : 0 }]}>
				<View
					style={{
						width: tam,
						height: tam,
						marginLeft: derecha ? -medio : 0,
						transform: [{ rotate: `${grados}deg` }],
					}}
				>
					{/* Empieza escondido en la otra mitad y aparece al girar. */}
					<View
						style={{
							position: 'absolute',
							left: derecha ? 0 : medio,
							width: medio,
							height: tam,
							borderWidth: grosor,
							borderColor: color,
							...(derecha
								? {
										borderRightWidth: 0,
										borderTopLeftRadius: medio,
										borderBottomLeftRadius: medio,
									}
								: {
										borderLeftWidth: 0,
										borderTopRightRadius: medio,
										borderBottomRightRadius: medio,
									}),
						}}
					/>
				</View>
			</View>
		);
	};
	const punta = (grados: number) => (
		<View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${grados}deg` }] }]}>
			<View
				style={{
					position: 'absolute',
					left: medio - grosor / 2,
					width: grosor,
					height: grosor,
					borderRadius: grosor / 2,
					backgroundColor: color,
				}}
			/>
		</View>
	);
	return (
		<View style={{ width: tam, height: tam }}>
			<View
				style={[
					StyleSheet.absoluteFill,
					{ borderWidth: grosor, borderColor: via, borderRadius: medio },
				]}
			/>
			{giro > 0 && (
				<>
					{mitad('derecha')}
					{giro > 180 && mitad('izquierda')}
					{punta(0)}
					{punta(giro)}
				</>
			)}
			<View style={s.centro}>{children}</View>
		</View>
	);
}

const s = StyleSheet.create({
	mitad: { position: 'absolute', top: 0, overflow: 'hidden' },
	centro: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
