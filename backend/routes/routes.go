package routes

import (
	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"

	"classin/api/config"
	"classin/api/controllers"
	apimw "classin/api/middleware"
	"classin/api/repositories"
)

func Register(e *echo.Echo, cfg *config.Config, db *repositories.DB, akun *controllers.AkunController, admin *controllers.AdminController, guruCtrl *controllers.GuruController, akademik *controllers.AkademikController, aksi *controllers.AksiController, storage *controllers.StorageController, chat *controllers.ChatController) {
	e.Use(apimw.CORS(cfg.AppOrigin))
	e.Use(apimw.RateLimit())
	e.Use(middleware.Logger())
	e.Use(middleware.Recover())

	e.GET("/api/v1/health", controllers.Health)
	e.GET("/ping", controllers.Ping) // deprecated: alias /api/v1/health
	// Publik: resolusi identifier login (email/username/NIS/NIP) sebelum Supabase Auth.
	e.POST("/api/v1/auth/identify", akun.Identify)

	legacyAdminRoles := []string{"admin_all", "admin", "tu", "kepsek"}
	userActionRoles := []string{"super_admin", "tata_usaha", "tu"}

	v1 := e.Group("/api/v1")
	v1.Use(apimw.Auth(db))
	v1.GET("/me", akun.Me)
	v1.PUT("/me", akun.UpdateMe)
	v1.GET("/akademik/bootstrap", akademik.Bootstrap)

	legacy := e.Group("/api")
	legacy.Use(apimw.Auth(db))
	legacy.Use(markLegacy)
	legacy.GET("/me", akun.Me)       // deprecated: alias /api/v1/me
	legacy.PUT("/me", akun.UpdateMe) // deprecated: alias /api/v1/me

	registerProfiles(v1.Group("/admin"), legacy.Group("/admin"), akun)

	v1.GET("/siswa/:id/pengampu", admin.SiswaPengampu)
	legacy.GET("/siswa/:id/pengampu", admin.SiswaPengampu) // deprecated: alias /api/v1/siswa/:id/pengampu

	adminV1 := v1.Group("/admin", apimw.RequireRole(legacyAdminRoles...))
	adminLegacy := legacy.Group("/admin", apimw.RequireRole(legacyAdminRoles...))
	registerDashboard(adminV1, adminLegacy, admin)
	registerCRUD(adminV1, adminLegacy, admin)

	userV1 := v1.Group("/admin", apimw.RequireRole(userActionRoles...))
	userLegacy := legacy.Group("/admin", apimw.RequireRole(userActionRoles...))
	userV1.POST("/users", akun.UserAction)
	userLegacy.POST("/users", akun.UserAction) // deprecated: alias /api/v1/admin/users

	// ---------- MASTER DATA GURU (khusus Tata Usaha) ----------
	tuGuru := v1.Group("/guru", apimw.RequireRole("super_admin", "tata_usaha", "tu", "admin_all", "admin"))
	tuGuru.GET("", guruCtrl.List)
	tuGuru.GET("/ekspor", guruCtrl.Export)
	tuGuru.GET("/:id", guruCtrl.Get)
	tuGuru.POST("", guruCtrl.Create)
	tuGuru.PUT("/:id", guruCtrl.Update)
	tuGuru.PATCH("/:id/status", guruCtrl.SetStatus)
	tuGuru.PATCH("/status-massal", guruCtrl.BulkSetStatus)
	tuGuru.POST("/:id/reset-password", guruCtrl.ResetPassword)
	tuGuru.DELETE("/:id", guruCtrl.Delete)

	// ---------- AKSI SISWA ----------
	siswa := v1.Group("", apimw.RequireRole("siswa"))
	siswa.POST("/tugas/:id/kumpul", aksi.KumpulTugas)
	siswa.DELETE("/tugas/:id/kumpul", aksi.BatalKumpul)
	siswa.POST("/kuis/:id/kirim", aksi.KirimKuis)
	siswa.GET("/presensi/saya", aksi.PresensiSiswa)

	// ---------- AKSI GURU ----------
	guru := v1.Group("/guru", apimw.RequireRole("guru", "guru_mapel"))
	guru.POST("/tugas", aksi.BuatTugas)
	guru.POST("/kuis", aksi.BuatKuis)
	guru.POST("/materi", aksi.BuatMateri)
	guru.PUT("/tugas/:id", aksi.UbahTugas)
	guru.DELETE("/tugas/:id", aksi.HapusTugas)
	guru.PUT("/materi/:id", aksi.UbahMateri)
	guru.DELETE("/materi/:id", aksi.HapusMateri)
	guru.PUT("/pengumpulan/:id/nilai", aksi.NilaiTugas)
	guru.POST("/presensi", aksi.SimpanPresensi)
	guru.GET("/presensi/:id", aksi.PresensiPengampu)

	// ---------- NOTIFIKASI ----------
	notif := v1.Group("/notifikasi")
	notif.POST("/read-all", aksi.BacaSemuaNotif)
	notif.POST("/:id/read", aksi.BacaNotif)

	// ---------- UPLOAD ----------
	files := v1.Group("/files")
	files.POST("", storage.Upload)

	// ---------- CHATBOT ----------
	// Semua peran yang login boleh bertanya; kuota dan penyaring topik di service.
	chatGroup := v1.Group("/chat", apimw.RequireRole("siswa", "guru", "guru_mapel", "wali_kelas", "kepala_sekolah", "super_admin", "admin_all", "admin"))
	chatGroup.POST("", chat.Tanya)
}

func markLegacy(next echo.HandlerFunc) echo.HandlerFunc {
	return func(c echo.Context) error {
		c.Set("legacy", true)
		return next(c)
	}
}

func registerProfiles(v1, legacy *echo.Group, akun *controllers.AkunController) {
	for _, g := range []*echo.Group{v1.Group("/profiles", apimw.RequireRole("admin_all", "admin", "tu", "kepsek")), legacy.Group("/profiles", apimw.RequireRole("admin_all", "admin", "tu", "kepsek"))} {
		g.GET("", func(c echo.Context) error { return akun.ListProfiles(c) })
		g.POST("", func(c echo.Context) error { return akun.CreateProfile(c) })
		g.PUT("/:id", func(c echo.Context) error { return akun.UpdateProfile(c) })
		g.DELETE("/:id", func(c echo.Context) error { return akun.DeleteProfile(c) })
	}
}

func registerDashboard(v1, legacy *echo.Group, admin *controllers.AdminController) {
	v1.GET("/dashboard", admin.Dashboard)
	legacy.GET("/dashboard", admin.Dashboard) // deprecated: alias /api/v1/admin/dashboard
}

func registerCRUD(v1, legacy *echo.Group, admin *controllers.AdminController) {
	resources := []struct {
		name     string
		readOnly bool
	}{
		{"classes", false}, {"jurusan", false}, {"mapel", false},
		{"siswa", false}, {"guru", false}, {"jadwal", false}, {"log", true},
		{"pengumuman", false}, {"presensi", false},
		{"tugas", false}, {"pengumpulan_tugas", false}, {"kuis", false},
		{"tahun_ajaran", false}, {"pengaturan", false},
		{"materi", false}, {"pertemuan", false}, {"soal_kuis", false},
		{"hasil_kuis", false}, {"notifikasi", false}, {"pengampu", false},
	}
	for _, resource := range resources {
		rv1 := v1.Group("/" + resource.name)
		rold := legacy.Group("/" + resource.name)
		rv1.GET("", admin.List(resource.name))
		rold.GET("", admin.List(resource.name)) // deprecated: alias /api/v1/admin/{resource}
		rv1.POST("", admin.Create(resource.name))
		rold.POST("", admin.Create(resource.name)) // deprecated: alias /api/v1/admin/{resource}
		if resource.readOnly {
			continue
		}
		rv1.PUT("/:id", admin.Update(resource.name))
		rold.PUT("/:id", admin.Update(resource.name)) // deprecated: alias /api/v1/admin/{resource}
		rv1.DELETE("/:id", admin.Delete(resource.name))
		rold.DELETE("/:id", admin.Delete(resource.name)) // deprecated: alias /api/v1/admin/{resource}
	}
}
