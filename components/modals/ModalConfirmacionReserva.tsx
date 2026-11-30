
import { Dialog, DialogTitle } from "@headlessui/react";
import { useEffect, useState } from "react";
import { AiOutlineMan, AiOutlineWoman } from "react-icons/ai";
import { FaPersonCircleQuestion } from "react-icons/fa6";
import { IoMdClose } from "react-icons/io";
import { LuArrowRight, LuDoorOpen } from "react-icons/lu";
import { IBox, IPaciente } from "../sucursal/types";
import toast from "react-hot-toast";
import { USER_ROLE } from "@/app/utils/constants";
import { useRouter } from "next/navigation";
import Loader from "../Loader";
import { useForm } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";

interface IBoxForm {
    horas: number;
    minutos: number;
}

export default function ModalConfirmacionReserva({
    show, rol, paciente, box, onClose, setBox
}: {
    show: boolean;
    rol: number;
    paciente: IPaciente | null;
    box: IBox | null;
    onClose: () => void;
    setBox: React.Dispatch<React.SetStateAction<IBox | null>>;
}) {
    const [confirmandoAsignacion, setConfirmandoAsignacion] = useState(false);
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors }
    } = useForm<IBoxForm>({
        defaultValues: {
            horas: 1,
            minutos: 0
        }
    });
    const queryClient = useQueryClient();

    const router = useRouter();

    useEffect(() => {
        if (show) {
            reset({ horas: 1, minutos: 0 });
        }
    }, [show, box?.id, reset]);

    const confirmarAsignacion = ({ horas, minutos }: IBoxForm) => {
        if (!paciente || !box || !Number.isFinite(horas) || !Number.isFinite(minutos)) {
            toast.error("Faltan datos para asignar box");
            return;
        }
        if (horas + minutos <= 0) {
            toast.error("La duración estimada debe ser mayor a cero");
            return;
        }
        const tiempoEstimado = (horas  * 60) + minutos;

        const asignacionExitosa = (pacienteId: string) => {
            if (rol === USER_ROLE.profesional) {
                router.push("/modulos/ficha?pacienteId=" + pacienteId);
            } else {
                setBox(null);
            }
        }

        setConfirmandoAsignacion(true);

        fetch("/api/profesional/asignacion", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                boxId: box?.id,
                pacienteId: paciente?.id,
                tiempoEstimado,
            }),
        })
        .then(res => res.json())
        .then(data => {
            console.log("RESPONSE /api/profesional/asignacion", data);
            if (!data.ok) {
                toast.error(data.error || "Error al asignar box");
            } else {
                onClose();
                asignacionExitosa(paciente?.id || "");
                toast.success("Box asignado exitosamente");
            }
        })
        .catch((err) => {
            toast.error("Error de red al asignar box");
            console.log("ERROR /api/profesional/asignacion", err);
        })
        .finally(() => {
            setConfirmandoAsignacion(false);
            queryClient.invalidateQueries({ queryKey: ["panoramica"] })
        });

        // Asignar paciente al box

    };

    const nombrePaciente = [paciente?.nombres, paciente?.apellidos].filter(Boolean).join(" ");

    return (<Dialog open={show} onClose={onClose} className="fixed z-50 inset-0 flex items-center justify-center p-4">
        <div className="fixed inset-0 bg-black/30" />
        <div className="relative bg-[#EFEADE] rounded-2xl shadow-xl p-5 md:p-7 z-10 w-full max-w-lg border border-[#d5c7aa]">
            <button
                type="button"
                className="absolute top-2 right-2 text-gray-400 hover:text-gray-700"
                onClick={onClose}
                aria-label="Cerrar confirmación"
            >
                <IoMdClose size={22} />
            </button>
            <DialogTitle className="font-bold text-xl text-[#68563c] pr-8">
                Confirmar asignación
            </DialogTitle>

            <div className="my-5 rounded-xl border border-[#d5c7aa] bg-white/70 p-4 md:p-5">
                <div className="flex items-center gap-3 md:gap-5">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f6eedb]">
                            {paciente?.genero === "F" && <AiOutlineWoman aria-hidden="true" className="text-2xl text-pink-600" />}
                            {paciente?.genero === "M" && <AiOutlineMan aria-hidden="true" className="text-2xl text-blue-600" />}
                            {paciente?.genero === "O" && <FaPersonCircleQuestion aria-hidden="true" className="text-2xl text-[#66754c]" />}
                            {!paciente?.genero && <FaPersonCircleQuestion aria-hidden="true" className="text-2xl text-gray-400" />}
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-medium uppercase tracking-wide text-[#8e7a4f]">Paciente</p>
                            <p className="truncate font-semibold text-[#453c2c]" title={nombrePaciente}>
                                {nombrePaciente || "Sin nombre"}
                            </p>
                        </div>
                    </div>

                    <LuArrowRight aria-hidden="true" className="h-8 w-8 shrink-0 text-[#8e9b6d] md:h-10 md:w-10" />

                    <div
                        className="flex shrink-0 flex-col items-center"
                        aria-label={`Box ${box?.numero ?? ""}`}
                    >
                        <div className="relative flex h-16 w-14 items-center justify-center">
                            <LuDoorOpen aria-hidden="true" className="absolute inset-0 h-full w-full text-[#66754c]" />
                            <span className="relative mb-1 mr-1 flex h-6 w-6 items-center justify-center rounded-md bg-[#66754c] text-xl font-bold text-white">
                                {box?.numero}
                            </span>
                        </div>
                        <span className="text-xs font-semibold uppercase tracking-wide text-[#68563c]">Box</span>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit(confirmarAsignacion)} noValidate>
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-semibold text-[#68563c]">
                        Duración estimada
                    </label>
                    <div className="flex items-end gap-3">
                        <div>
                            <label htmlFor="duracion-horas" className="mb-1 block text-xs text-gray-600">Horas</label>
                            <input
                                id="duracion-horas"
                                {...register("horas", {
                                    valueAsNumber: true,
                                    required: "Ingresa las horas",
                                    min: { value: 0, message: "Las horas no pueden ser negativas" },
                                    max: { value: 12, message: "El máximo es 12 horas" },
                                    validate: value => Number.isInteger(value) || "Ingresa un número entero"
                                })}
                                type="number"
                                min={0}
                                max={12}
                                step={1}
                                inputMode="numeric"
                                className="w-24 rounded-lg border border-[#d5c7aa] bg-white px-3 py-2 text-center text-lg text-[#453c2c] outline-none focus:border-[#ac9164] focus:ring-2 focus:ring-[#fad379]/40"
                                aria-label="Horas estimadas"
                            />
                            {errors.horas && <p role="alert" className="mt-1 text-xs text-red-600">{errors.horas.message}</p>}
                        </div>
                        <span className="pb-2 text-xl font-medium text-[#8e7a4f]">:</span>
                        <div>
                            <label htmlFor="duracion-minutos" className="mb-1 block text-xs text-gray-600">Minutos</label>
                            <input
                                id="duracion-minutos"
                                {...register("minutos", {
                                    valueAsNumber: true,
                                    required: "Ingresa los minutos",
                                    min: { value: 0, message: "Los minutos no pueden ser negativos" },
                                    max: { value: 59, message: "El máximo es 59 minutos" },
                                    validate: value => Number.isInteger(value) || "Ingresa un número entero"
                                })}
                                type="number"
                                min={0}
                                max={59}
                                step={1}
                                inputMode="numeric"
                                className="w-24 rounded-lg border border-[#d5c7aa] bg-white px-3 py-2 text-center text-lg text-[#453c2c] outline-none focus:border-[#ac9164] focus:ring-2 focus:ring-[#fad379]/40"
                                aria-label="Minutos estimados"
                            />
                            {errors.minutos && <p role="alert" className="mt-1 text-xs text-red-600">{errors.minutos.message}</p>}
                        </div>
                    </div>
                    <p className="mt-2 text-xs text-gray-500">Indica cuánto tiempo se estima que estará ocupado el box.</p>
                </div>
                <div className="flex gap-2 mt-6">
                    <button
                        className="relative flex-1 rounded-full bg-[#66754c] hover:bg-[#8e9b6d] text-white font-semibold py-2 transition disabled:opacity-50 shadow"
                        type="submit"
                        disabled={confirmandoAsignacion}
                    >
                        {confirmandoAsignacion && <div className="absolute w-full">
                            <div className="-mt-1">
                                <Loader texto="" />
                            </div>
                        </div>} Confirmar
                    </button>
                    <button
                        type="button"
                        className="flex-1 rounded-full bg-[#d5c7aa] hover:bg-[#ac9164] text-[#68563c] hover:text-white font-semibold py-2 transition shadow"
                        onClick={onClose}
                        disabled={confirmandoAsignacion}
                    >
                        Cancelar
                    </button>                    
                </div>
            </form>
        </div>
    </Dialog>);
}