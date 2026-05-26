import { IsArray, IsIn, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class TablePreferencesDto {
  @IsArray()
  @IsString({ each: true })
  visibleColumns: string[];

  @IsString()
  defaultSort: string;
}

export class PreferencesDto {
  @IsString()
  @IsIn(['light', 'dark'])
  theme: string;

  @ValidateNested()
  @Type(() => TablePreferencesDto)
  tablePreferences: TablePreferencesDto;
}
