<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            if (! Schema::hasColumn('products', 'featured_order')) {
                $col = $table->unsignedInteger('featured_order')->nullable();
                if (Schema::hasColumn('products', 'is_featured')) {
                    $col->after('is_featured');
                }
            }
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            if (Schema::hasColumn('products', 'featured_order')) {
                $table->dropColumn('featured_order');
            }
        });
    }
};