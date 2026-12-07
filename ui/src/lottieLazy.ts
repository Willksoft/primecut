/**
 * La puerta a Lottie desde lo que ya está a la vista: el importador y el exportador pesan y casi
 * nunca se usan, así que su código se carga la primera vez que se piden.
 */
import type { SaveLottie } from './lottieSave'

export const isLottieFile = (file: File): boolean => /\.(json|lottie)$/i.test(file.name)

export const insertLottieFile = async (file: File, at: number): Promise<void> => (await import('./lottieFiles')).insertLottieFile(file, at)

export const pickLottie = async (at: number): Promise<void> => (await import('./lottieFiles')).pickLottie(at)

export const saveLottie = async (options?: SaveLottie): Promise<boolean> => (await import('./lottieSave')).saveLottie(options)
