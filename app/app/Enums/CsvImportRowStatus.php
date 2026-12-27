<?php

namespace App\Enums;

enum CsvImportRowStatus: string
{
    case Pending = 'pending';
    case Imported = 'imported';
    case Failed = 'failed';
}
