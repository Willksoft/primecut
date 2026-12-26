// Lo mínimo de WPF que usan los archivos compartidos con Windows, para compilarlos en Mac sin cambiarlos. Aquí no hay
// ventana propia: la interfaz la pinta Chromium conectado al modo servidor (BrowserServer). Lo que en Windows abre algo
// en pantalla (mensajes, elegir archivos, portapapeles) lo hace macOS con sus propias órdenes (MacSystem).
using System.ComponentModel;
using PrimeCut.Mac;

namespace System.Windows
{
    public enum WindowState { Normal, Minimized, Maximized }
    public enum WindowStyle { None, SingleBorderWindow, ThreeDBorderWindow, ToolWindow }
    public enum ResizeMode { NoResize, CanMinimize, CanResize, CanResizeWithGrip }
    public enum WindowStartupLocation { Manual, CenterScreen, CenterOwner }
    public enum TextWrapping { WrapWithOverflow, NoWrap, Wrap }
    public enum MessageBoxButton { OK, OKCancel, YesNoCancel, YesNo }
    public enum MessageBoxImage { None = 0, Error = 16, Question = 32, Warning = 48, Information = 64 }
    public enum MessageBoxResult { None = 0, OK = 1, Cancel = 2, Yes = 6, No = 7 }

    public readonly record struct Point(double X, double Y)
    {
        public static Vector operator -(Point a, Point b) => new(a.X - b.X, a.Y - b.Y);
        public static Point operator +(Point a, Vector b) => new(a.X + b.X, a.Y + b.Y);
        public static Point operator -(Point a, Vector b) => new(a.X - b.X, a.Y - b.Y);
    }

    public readonly record struct Vector(double X, double Y)
    {
        public static Vector operator *(Vector a, double k) => new(a.X * k, a.Y * k);
        public static Vector operator *(double k, Vector a) => new(a.X * k, a.Y * k);
        public double Length => Math.Sqrt(X * X + Y * Y);
    }
    public readonly record struct Rect(double Left, double Top, double Width, double Height);
    public readonly record struct Thickness(double Left, double Top, double Right, double Bottom);

    public readonly record struct FontWeight(int Value);
    public static class FontWeights
    {
        public static FontWeight Normal => new(400);
        public static FontWeight SemiBold => new(600);
        public static FontWeight Bold => new(700);
    }

    public static class SystemParameters
    {
        /// <summary>No hay ventana que colocar: una pantalla corriente.</summary>
        public static Rect WorkArea => new(0, 0, 1440, 900);
    }

    public static class Clipboard
    {
        public static void SetText(string text) => MacSystem.CopyText(text);
    }

    public static class MessageBox
    {
        public static MessageBoxResult Show(string text) => Show(text, "Prime Cut Pro");
        public static MessageBoxResult Show(string text, string caption, MessageBoxButton button = MessageBoxButton.OK, MessageBoxImage icon = MessageBoxImage.None) =>
            MacSystem.Ask(caption, text, button);
        public static MessageBoxResult Show(Window? owner, string text, string caption, MessageBoxButton button = MessageBoxButton.OK, MessageBoxImage icon = MessageBoxImage.None) =>
            MacSystem.Ask(caption, text, button);
    }

    public class RoutedEventArgs : EventArgs;

    /// <summary>
    /// La «ventana» de Mac: guarda lo que los archivos compartidos le ponen y lanza sus eventos como WPF (al abrir,
    /// Loaded; al cerrar, Closing y Closed). El bucle de mensajes es el de <see cref="Threading.Dispatcher"/>.
    /// </summary>
    public class Window
    {
        public string Title { get; set; } = "";
        public double Width { get; set; }
        public double Height { get; set; }
        public double Left { get; set; }
        public double Top { get; set; }
        public double MinWidth { get; set; }
        public double MinHeight { get; set; }
        public bool Topmost { get; set; }
        public bool ShowActivated { get; set; } = true;
        public bool ShowInTaskbar { get; set; } = true;
        public WindowState WindowState { get; set; }
        public WindowStyle WindowStyle { get; set; } = WindowStyle.SingleBorderWindow;
        public ResizeMode ResizeMode { get; set; } = ResizeMode.CanResize;
        public WindowStartupLocation WindowStartupLocation { get; set; }
        public object? Content { get; set; }
        public object? Background { get; set; }
        public Threading.Dispatcher Dispatcher { get; } = Threading.Dispatcher.Main;

        public bool Focus() => true;

        public event EventHandler? SourceInitialized;
        public event EventHandler<RoutedEventArgs>? Loaded;
        public event EventHandler<CancelEventArgs>? Closing;
        public event EventHandler? Closed;

        private bool closed;
        private bool shown;

        /// <summary>Arranca: como WPF, solo la primera vez que se enseña (volver de Google la enseña otra vez).</summary>
        public void Show()
        {
            if (shown) return;
            shown = true;
            SourceInitialized?.Invoke(this, EventArgs.Empty);
            Loaded?.Invoke(this, new RoutedEventArgs());
        }

        /// <summary>Pone delante la ventana de mac/, que es la que se ve.</summary>
        public bool Activate()
        {
            MacSystem.BringToFront();
            return true;
        }

        public void Close()
        {
            if (closed) return;
            var asking = new CancelEventArgs();
            Closing?.Invoke(this, asking);
            if (asking.Cancel) return;
            closed = true;
            Closed?.Invoke(this, EventArgs.Empty);
            Dispatcher.Stop();
        }
    }
}

namespace System.Windows.Controls
{
    public enum Orientation { Horizontal, Vertical }

    public class TextBlock
    {
        public string Text { get; set; } = "";
        public object? Foreground { get; set; }
        public double FontSize { get; set; }
        public double LineHeight { get; set; }
        public TextWrapping TextWrapping { get; set; }
        public FontWeight FontWeight { get; set; }
        public Thickness Margin { get; set; }
    }

    public class Button
    {
        public object? Content { get; set; }
        public Thickness Padding { get; set; }
        public Thickness Margin { get; set; }
        public event EventHandler<RoutedEventArgs>? Click;
        public void Press() => Click?.Invoke(this, new RoutedEventArgs());
    }

    public class StackPanel
    {
        public Orientation Orientation { get; set; } = Orientation.Vertical;
        public Thickness Margin { get; set; }
        public List<object> Children { get; } = [];
    }
}

namespace System.Windows.Media
{
    public readonly record struct Color(byte A, byte R, byte G, byte B)
    {
        public static Color FromRgb(byte r, byte g, byte b) => new(255, r, g, b);
        public static Color FromArgb(byte a, byte r, byte g, byte b) => new(a, r, g, b);
    }

    public class Brush;

    public class SolidColorBrush(Color color) : Brush
    {
        public Color Color { get; } = color;
    }
}

namespace System.Windows.Interop
{
    public class WindowInteropHelper(Window window)
    {
        public Window Window { get; } = window;
        public nint Handle => 0;
    }
}

namespace System.Windows.Threading
{
    using System.Collections.Concurrent;

    public enum DispatcherPriority { Background = 4, Normal = 9, Send = 10 }

    /// <summary>
    /// Un solo hilo que atiende lo que le mandan, como el de la ventana de WPF: los archivos compartidos dan por hecho
    /// que todo lo de la ventana pasa en orden y en el mismo hilo.
    /// </summary>
    public sealed class Dispatcher : SynchronizationContext
    {
        public static Dispatcher Main { get; } = new();

        private readonly BlockingCollection<(SendOrPostCallback Work, object? State)> queue = [];
        private int thread = -1;

        /// <summary>Atiende la cola en este hilo hasta que se cierre la ventana.</summary>
        public void Run()
        {
            thread = Environment.CurrentManagedThreadId;
            SetSynchronizationContext(this);
            foreach (var (work, state) in queue.GetConsumingEnumerable())
            {
                try
                {
                    work(state);
                }
                catch (Exception e)
                {
                    // Un fallo en una orden no tumba la aplicación: se cuenta y se sigue (como el aviso de WPF).
                    Console.Error.WriteLine($"Prime Cut Pro: {e}");
                }
            }
        }

        public void Stop() => queue.CompleteAdding();

        public bool CheckAccess() => Environment.CurrentManagedThreadId == thread;

        public override void Post(SendOrPostCallback d, object? state)
        {
            if (!queue.IsAddingCompleted) queue.Add((d, state));
        }

        public override void Send(SendOrPostCallback d, object? state)
        {
            if (CheckAccess())
            {
                d(state);
                return;
            }
            using var done = new ManualResetEventSlim();
            Exception? failure = null;
            Post(_ =>
            {
                try
                {
                    d(state);
                }
                catch (Exception e)
                {
                    failure = e;
                }
                finally
                {
                    done.Set();
                }
            }, null);
            done.Wait();
            if (failure is not null) throw failure;
        }

        public void Invoke(Action action) => Send(_ => action(), null);

        public T Invoke<T>(Func<T> work)
        {
            T result = default!;
            Send(_ => result = work(), null);
            return result;
        }

        public Task InvokeAsync(Action action, DispatcherPriority priority = DispatcherPriority.Normal)
        {
            var done = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
            Post(_ =>
            {
                try
                {
                    action();
                    done.SetResult();
                }
                catch (Exception e)
                {
                    done.SetException(e);
                }
            }, null);
            return done.Task;
        }

        public Task<T> InvokeAsync<T>(Func<T> work, DispatcherPriority priority = DispatcherPriority.Normal)
        {
            var done = new TaskCompletionSource<T>(TaskCreationOptions.RunContinuationsAsynchronously);
            Post(_ =>
            {
                try
                {
                    done.SetResult(work());
                }
                catch (Exception e)
                {
                    done.SetException(e);
                }
            }, null);
            return done.Task;
        }

        public Task BeginInvoke(Action action) => InvokeAsync(action);

        public Task BeginInvoke(DispatcherPriority priority, Action action) => InvokeAsync(action, priority);
    }

    /// <summary>Un reloj que avisa en el hilo de la ventana.</summary>
    public sealed class DispatcherTimer
    {
        private Timer? timer;
        public TimeSpan Interval { get; set; } = TimeSpan.FromSeconds(1);
        public event EventHandler? Tick;
        public bool IsEnabled => timer is not null;

        public void Start()
        {
            timer?.Dispose();
            timer = new Timer(_ => Dispatcher.Main.Post(__ => Tick?.Invoke(this, EventArgs.Empty), null), null, Interval, Interval);
        }

        public void Stop()
        {
            timer?.Dispose();
            timer = null;
        }
    }
}
