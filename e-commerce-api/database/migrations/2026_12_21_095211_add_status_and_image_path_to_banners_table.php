<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('banners', function (Blueprint $table) {
            if (! Schema::hasColumn('banners', 'image_path')) {
                $table->string('image_path')->nullable()->after('image_url');
            }
            if (! Schema::hasColumn('banners', 'status')) {
                $table->string('status', 20)->default('draft')->after('is_active');
            }
        });
    }

    public function down(): void
    {
        Schema::table('banners', function (Blueprint $table) {
            if (Schema::hasColumn('banners', 'status')) {
                $table->dropColumn('status');
            }
            if (Schema::hasColumn('banners', 'image_path')) {
                $table->dropColumn('image_path');
            }
        });
    }
};