using System.Diagnostics;
using System.Reflection;
using System.Text;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace StylusThemes;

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
            MessageBox.Show(ex.Message, "Stylus Themes", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}

internal sealed class MainForm : Form
{
    private const string Host = "stylus.local";
    private const string Origin = "https://" + Host;

    private readonly WebView2 _view = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(5, 5, 6) };
    private readonly Assembly _asm = Assembly.GetExecutingAssembly();
    private readonly Dictionary<string, string> _map = new(StringComparer.OrdinalIgnoreCase);

    public MainForm()
    {
        Text = "Stylus Themes // VOLT NOIR";
        try { Icon = Icon.ExtractAssociatedIcon(Environment.ProcessPath ?? Application.ExecutablePath); } catch { }
        Width = 1440;
        Height = 920;
        MinimumSize = new Size(920, 620);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(5, 5, 6);
        KeyPreview = true;
        Controls.Add(_view);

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

    private void OnKeyDown(object sender, KeyEventArgs e)
    {
        if (e.KeyCode == Keys.F11)
        {
            if (FormBorderStyle == FormBorderStyle.None)
            {
                FormBorderStyle = FormBorderStyle.Sizable;
                WindowState = FormWindowState.Normal;
            }
            else
            {
                FormBorderStyle = FormBorderStyle.None;
                WindowState = FormWindowState.Maximized;
            }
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
            "StylusThemes", "WebView2");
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
                MessageBox.Show(this, "Falha ao carregar a interface (" + e.WebErrorStatus + ").", "Stylus Themes",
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
