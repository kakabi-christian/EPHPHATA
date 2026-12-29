<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

class Goal_sunday_service extends Model
{
    protected $table = 'goals_sundays_service';

    protected $fillable = [
        'sunday_service_id', 'created_by', 'target_count',
        'bergers_count', 'count_per_berger', 'final_count', 'status',
    ];

    public function sundayService()
    {
        return $this->belongsTo(Sunday_service::class, 'sunday_service_id');
    }

    // final_count = nombre de brebis pointées "présent" pour ce culte
    public function actualiserStatut(): self
    {
        $culte = $this->sundayService;
        $presents = Availabilitie::where('sunday_service_id', $this->sunday_service_id)
            ->where('status', Availabilitie::STATUS_PRESENT)
            ->count();
        $passe = Carbon::parse($culte->service_date)->lt(today());

        $this->final_count = $presents;
        $this->status = match (true) {
            $culte->status === 'cancelled' => 'cancelled',
            $presents >= $this->target_count => 'achieved',
            $passe => 'not_achieved',
            default => 'in_progress',
        };
        $this->save(); // n'écrit que si quelque chose a changé

        return $this;
    }
}
