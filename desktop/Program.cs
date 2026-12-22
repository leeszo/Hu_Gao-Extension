using System.Diagnostics;
using System.Drawing.Drawing2D;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace LunysThemes;

internal static class Program
{
    [STAThread]
    private static void Main()
    {
        ApplicationConfiguration.Initialize();
        try
        {
            Application.Run(new MainForm());
        }
        catch (Exception ex)
        {
            MessageBox.Show(ex.Message, "Looni Extension", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}

internal sealed class MainForm : Form
{
    private const string Host = "lunys.local";
    private const string Origin = "https://" + Host;
    private const int TitleHeight = 38;
    private const int ResizeBorder = 6;
    private const int WmNcHitTest = 0x0084;
    private const int WmNcLButtonDown = 0x00A1;
    private const int HtCaption = 2;

    [DllImport("user32.dll")]
    private static extern bool ReleaseCapture();

    [DllImport("user32.dll")]
    private static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attribute, ref int value, int size);

    private readonly WebView2 _view = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(5, 5, 6) };
    private readonly Panel _body = new() { Dock = DockStyle.Fill, BackColor = Color.FromArgb(5, 5, 6) };
    private readonly Panel _titleBar = new() { Dock = DockStyle.Top, Height = TitleHeight, BackColor = Color.FromArgb(8, 8, 10) };
    private readonly Assembly _asm = Assembly.GetExecutingAssembly();
    private readonly Dictionary<string, string> _map = new(StringComparer.OrdinalIgnoreCase);

    private bool _fullscreen;
    private Rectangle _restoreBounds;

    public MainForm()
    {
        Text = "Looni Extension // VOLT NOIR";
        try { Icon = Icon.ExtractAssociatedIcon(Environment.ProcessPath ?? Application.ExecutablePath); } catch { }
        FormBorderStyle = FormBorderStyle.None;
        Width = 1440;
        Height = 920;
        MinimumSize = new Size(920, 620);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(5, 5, 6);
        KeyPreview = true;
        DoubleBuffered = true;

        BuildTitleBar();
        _body.Controls.Add(_view);
        Controls.Add(_body);
        Controls.Add(_titleBar);

        foreach (var name in _asm.GetManifestResourceNames())
        {
            var key = name.Replace('\\', '/');
            const string prefix = "wwwroot/";
            var idx = key.IndexOf(prefix, StringComparison.OrdinalIgnoreCase);
            if (idx >= 0) _map[key[(idx + prefix.Length)..]] = name;
        }

        Load += async (_, _) => await InitAsync();
        KeyDown += OnKeyDown;
    }

    private void BuildTitleBar()
    {
        var line = new Panel { Dock = DockStyle.Bottom, Height = 1, BackColor = Color.FromArgb(27, 27, 29) };
        _titleBar.Controls.Add(line);

        var brand = new Label
        {
            AutoSize = true,
            Text = "LY//",
            ForeColor = Color.FromArgb(212, 255, 63),
            BackColor = Color.Transparent,
            Font = new Font("Consolas", 10.5f, FontStyle.Bold),
            Location = new Point(14, 10),
        };
        var name = new Label
        {
            AutoSize = true,
            Text = "LOONI EXTENSION",
            ForeColor = Color.FromArgb(244, 242, 233),
            BackColor = Color.Transparent,
            Font = new Font("Bahnschrift", 9.5f, FontStyle.Regular),
            Location = new Point(60, 10),
        };
        var tag = new Label
        {
            AutoSize = true,
            Text = "// VOLT NOIR",
            ForeColor = Color.FromArgb(122, 122, 114),
            BackColor = Color.Transparent,
            Font = new Font("Consolas", 8f, FontStyle.Regular),
            Location = new Point(166, 12),
        };
        _titleBar.Controls.Add(brand);
        _titleBar.Controls.Add(name);
        _titleBar.Controls.Add(tag);

        var close = MakeTitleButton("×", "Fechar", 46, true);
        var maximize = MakeTitleButton("□", "Maximizar / restaurar", 42, false);
        var minimize = MakeTitleButton("—", "Minimizar", 42, false);
        close.Click += (_, _) => Close();
        maximize.Click += (_, _) => ToggleMaximize();
        minimize.Click += (_, _) => WindowState = FormWindowState.Minimized;
        _titleBar.Controls.Add(close);
        _titleBar.Controls.Add(maximize);
        _titleBar.Controls.Add(minimize);

        foreach (Control c in new Control[] { _titleBar, line, brand, name, tag })
        {
            c.MouseDown += TitleMouseDown;
            c.DoubleClick += (_, _) => ToggleMaximize();
        }
    }

    private Button MakeTitleButton(string glyph, string tip, int width, bool danger)
    {
        var b = new Button
        {
            Text = glyph,
            AccessibleName = tip,
            Dock = DockStyle.Right,
            Width = width,
            Height = TitleHeight,
            FlatStyle = FlatStyle.Flat,
            BackColor = Color.FromArgb(8, 8, 10),
            ForeColor = Color.FromArgb(154, 154, 143),
            Font = new Font("Segoe UI Symbol", 10f, FontStyle.Regular),
            TabStop = false,
            Cursor = Cursors.Hand,
        };
        b.FlatAppearance.BorderSize = 0;
        b.FlatAppearance.MouseOverBackColor = danger ? Color.FromArgb(255, 77, 109) : Color.FromArgb(27, 28, 30);
        b.FlatAppearance.MouseDownBackColor = danger ? Color.FromArgb(210, 45, 80) : Color.FromArgb(40, 42, 45);
        b.MouseEnter += (_, _) => b.ForeColor = danger ? Color.White : Color.FromArgb(212, 255, 63);
        b.MouseLeave += (_, _) => b.ForeColor = Color.FromArgb(154, 154, 143);
        return b;
    }

    private void TitleMouseDown(object sender, MouseEventArgs e)
    {
        if (e.Button != MouseButtons.Left) return;
        if (e.Clicks == 2) { ToggleMaximize(); return; }
        ReleaseCapture();
        SendMessage(Handle, WmNcLButtonDown, (IntPtr)HtCaption, IntPtr.Zero);
    }

    private void ToggleMaximize()
    {
        if (_fullscreen) return;
        WindowState = WindowState == FormWindowState.Maximized ? FormWindowState.Normal : FormWindowState.Maximized;
    }

    private void ToggleFullscreen()
    {
        _fullscreen = !_fullscreen;
        _titleBar.Visible = !_fullscreen;
        if (_fullscreen)
        {
            _restoreBounds = Bounds;
            WindowState = FormWindowState.Normal;
            Bounds = Screen.FromControl(this).Bounds;
        }
        else
        {
            Bounds = _restoreBounds;
        }
    }

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        // Barra de título / moldura no modo escuro do DWM (sem faixa branca).
        try
        {
            int dark = 1;
            DwmSetWindowAttribute(Handle, 20, ref dark, sizeof(int)); // DWMWA_USE_IMMERSIVE_DARK_MODE
            DwmSetWindowAttribute(Handle, 19, ref dark, sizeof(int)); // fallback builds antigos
            int round = 2;
            DwmSetWindowAttribute(Handle, 33, ref round, sizeof(int)); // DWMWA_WINDOW_CORNER_PREFERENCE = ROUND
        }
        catch { }
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == WmNcHitTest && !_fullscreen && WindowState == FormWindowState.Normal)
        {
            var raw = m.LParam.ToInt64();
            var screen = new Point((short)(raw & 0xFFFF), (short)((raw >> 16) & 0xFFFF));
            var p = PointToClient(screen);
            bool left = p.X <= ResizeBorder;
            bool right = p.X >= ClientSize.Width - ResizeBorder;
            bool top = p.Y <= ResizeBorder;
            bool bottom = p.Y >= ClientSize.Height - ResizeBorder;
            int hit = 0;
            if (top && left) hit = 13;
            else if (top && right) hit = 14;
            else if (bottom && left) hit = 16;
            else if (bottom && right) hit = 17;
            else if (left) hit = 10;
            else if (right) hit = 11;
            else if (top) hit = 12;
            else if (bottom) hit = 15;
            if (hit != 0)
            {
                m.Result = (IntPtr)hit;
                return;
            }
        }
        base.WndProc(ref m);
    }

    private void OnKeyDown(object sender, KeyEventArgs e)
    {
        if (e.KeyCode == Keys.F11)
        {
            ToggleFullscreen();
            e.Handled = true;
        }
        else if (e.KeyCode == Keys.Escape && _fullscreen)
        {
            ToggleFullscreen();
            e.Handled = true;
        }
        else if (e.KeyCode == Keys.F5)
        {
            _view.Reload();
            e.Handled = true;
        }
    }

    private async Task InitAsync()
    {
        var userData = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "LunysThemes", "WebView2");
        var env = await CoreWebView2Environment.CreateAsync(null, userData);
        await _view.EnsureCoreWebView2Async(env);

        var core = _view.CoreWebView2;
        core.Settings.AreDefaultContextMenusEnabled = false;
        core.Settings.IsStatusBarEnabled = false;
        core.Settings.IsZoomControlEnabled = true;
        core.Settings.AreDevToolsEnabled = true;

        core.AddWebResourceRequestedFilter(Origin + "/*", CoreWebView2WebResourceContext.All);
        core.WebResourceRequested += OnRequest;
        core.NewWindowRequested += (_, e) =>
        {
            e.Handled = true;
            try { Process.Start(new ProcessStartInfo(e.Uri) { UseShellExecute = true }); } catch { }
        };
        core.NavigationCompleted += (_, e) =>
        {
            if (!e.IsSuccess)
                MessageBox.Show(this, "Falha ao carregar a interface (" + e.WebErrorStatus + ").", "Looni Extension",
                    MessageBoxButtons.OK, MessageBoxIcon.Warning);
        };

        core.Navigate(Origin + "/index.html");
    }

    private void OnRequest(object sender, CoreWebView2WebResourceRequestedEventArgs e)
    {
        if (!Uri.TryCreate(e.Request.Uri, UriKind.Absolute, out var uri)) return;
        if (!string.Equals(uri.Host, Host, StringComparison.OrdinalIgnoreCase)) return;

        var path = Uri.UnescapeDataString(uri.AbsolutePath).TrimStart('/');
        if (string.IsNullOrEmpty(path)) path = "index.html";

        if (path.Contains("..") || !_map.TryGetValue(path, out var resName))
        {
            e.Response = MakeResponse(404, "text/plain; charset=utf-8", "404 — " + path);
            return;
        }

        using var s = _asm.GetManifestResourceStream(resName);
        if (s == null)
        {
            e.Response = MakeResponse(404, "text/plain; charset=utf-8", "404 — " + path);
            return;
        }
        var ms = new MemoryStream();
        s.CopyTo(ms);
        ms.Position = 0;
        e.Response = _view.CoreWebView2.Environment.CreateWebResourceResponse(
            ms, 200, "OK", "Content-Type: " + Mime(path) + "\r\nCache-Control: no-store");
    }

    private CoreWebView2WebResourceResponse MakeResponse(int status, string type, string body)
    {
        var ms = new MemoryStream(Encoding.UTF8.GetBytes(body));
        return _view.CoreWebView2.Environment.CreateWebResourceResponse(
            ms, status, status == 200 ? "OK" : "Not Found", "Content-Type: " + type);
    }

    private static string Mime(string p) => Path.GetExtension(p).ToLowerInvariant() switch
    {
        ".html" or ".htm" => "text/html; charset=utf-8",
        ".css" => "text/css; charset=utf-8",
        ".js" or ".mjs" => "text/javascript; charset=utf-8",
        ".json" => "application/json; charset=utf-8",
        ".webmanifest" => "application/manifest+json; charset=utf-8",
        ".png" => "image/png",
        ".jpg" or ".jpeg" => "image/jpeg",
        ".webp" => "image/webp",
        ".gif" => "image/gif",
        ".svg" => "image/svg+xml",
        ".ico" => "image/x-icon",
        ".woff2" => "font/woff2",
        ".woff" => "font/woff",
        ".ttf" => "font/ttf",
        ".mp4" or ".webm" => "video/" + Path.GetExtension(p).TrimStart('.').ToLowerInvariant(),
        ".txt" or ".md" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    };
}
