using System.Security.Principal;

namespace PrimeCut.App;

/// <summary>
/// Una sola Prime Cut Pro abierta por cuenta de Windows. Dos ventanas del editor se pisarían el proyecto, el autoguardado
/// y la biblioteca. Quien llega segundo le pide a la primera que se ponga delante y se cierra.
/// No cuentan las ejecuciones sin ventana que usan los agentes (<c>--cuadros</c>, <c>--tarea</c>, <c>--pintor</c>), la
/// autoprueba ni el servidor para el navegador: esas siguen pudiendo correr a la vez que la ventana.
/// </summary>
public static class SingleInstance
{
    private static readonly string MutexName = $@"Local\PrimeCutPro.Instancia.{WindowsIdentity.GetCurrent().User?.Value ?? Environment.UserName}";

    /// <summary>El mutex se queda abierto mientras viva el proceso: al cerrarse, Windows lo libera solo.</summary>
    private static Mutex? held;

    /// <summary>True si es una ejecución con ventana de la persona (no una de las de agentes, pruebas o servidor).</summary>
    public static bool Interactive(string[] args) => args.Length == 0 || args[0] is not ("--selftest" or "--cuadros" or "--tarea" or "--pintor" or "--servidor");

    /// <summary>
    /// True si esta es la única (puede abrirse). False si ya había otra y se le pidió que se ponga delante.
    /// La primera puede estar arrancando o cerrándose (al actualizar): se espera un poco a que conteste o se libere.
    /// Si nadie contesta en diez segundos se abre igualmente, para no dejar a la persona sin poder entrar.
    /// </summary>
    public static bool TryBecomeOnly()
    {
        held = new Mutex(false, MutexName);
        var limit = DateTime.UtcNow.AddSeconds(10);
        while (true)
        {
            try
            {
                if (held.WaitOne(0)) return true;
            }
            catch (AbandonedMutexException)
            {
                // La anterior terminó de golpe sin soltarlo: ahora es de esta.
                return true;
            }
            if (OpenWith.SendActivate()) return false;
            if (DateTime.UtcNow > limit) return true;
            Thread.Sleep(300);
        }
    }
}
