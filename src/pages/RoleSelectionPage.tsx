import { Box, Button, Typography, Alert } from '@mui/material';
import RoleCard from '@/components/auth/register/RoleCard';
import { useRegister } from '@/hooks/useRegister';
import dropshipperImg from '@/assets/svg/dropshipper-role-auth.svg';
import providerImg from '@/assets/svg/provider-role-auth.svg';
import backgroundImg from '@/assets/svg/background-select-role-auth.svg';

const RoleSelectionPage = () => {
  const {
    selectedRole,
    setSelectedRole,
    serverError,
    isSubmittingRole,
    onSubmitRole,
    Role,
  } = useRegister();

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: { xs: 'center', md: 'flex-start' },
        backgroundImage: `url(${backgroundImg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        px: { xs: 2, sm: 3, md: 0 },
        pl: { md: 8 },
        pr: { md: 2 },
        py: 4,
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: 560,
          backgroundColor: 'background.paper',
          borderRadius: { xs: 3, sm: '24px' },
          p: { xs: 2.5, sm: 4 },
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          maxHeight: { xs: 'none', md: '95vh' },
          overflowY: { xs: 'visible', md: 'auto' },
        }}
      >
        <Typography
          sx={{
            fontSize: '22px',
            fontWeight: 700,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'primary.main',
            textAlign: { xs: 'left', sm: 'center' },
          }}
        >
          Droppers
        </Typography>

        <Typography
          variant="h1"
          sx={{
            textAlign: { xs: 'left', sm: 'center' },
            fontSize: { xs: '24px', sm: '32px' },
            lineHeight: { xs: '32px', sm: '48px' },
          }}
        >
          ¡Te damos la bienvenida!
        </Typography>

        <Typography
          variant="h3"
          sx={{ textAlign: { xs: 'left', sm: 'center' } }}
        >
          Elegí como querés usar Droppers
        </Typography>

        <Typography
          variant="body1"
          sx={{
            color: 'text.secondary',
            textAlign: { xs: 'left', sm: 'center' },
          }}
        >
          Podés ser Dropshipper y Proveedor al mismo tiempo. También podes comenzar como alguna de
          las dos opciones y luego podrás añadir otro rol si te hace falta.
        </Typography>

        {serverError && <Alert severity="error">{serverError}</Alert>}

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            gap: 2,
          }}
        >
          <RoleCard
            image={dropshipperImg}
            title="Como Dropshipper"
            description="Quiero conectar mi tienda online y vender productos de diferentes proveedores de Droppers."
            selected={selectedRole === Role.DROPSHIPPER}
            onClick={() => setSelectedRole(Role.DROPSHIPPER)}
          />
          <RoleCard
            image={providerImg}
            title="Como Proveedor"
            description="Quiero agregar a Droppers productos que tengo en stock para que los Dropshippers los vendan."
            selected={selectedRole === Role.PROVIDER}
            onClick={() => setSelectedRole(Role.PROVIDER)}
          />
        </Box>

        <Button
          variant="contained"
          fullWidth
          disabled={isSubmittingRole || !selectedRole}
          onClick={() => void onSubmitRole()}
          sx={{ mt: 1 }}
        >
          {isSubmittingRole ? 'Guardando...' : 'Comenzar'}
        </Button>
      </Box>
    </Box>
  );
};

export default RoleSelectionPage;